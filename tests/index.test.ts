// ── External Dependencies & Registrations
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import { describe, expect, it, vi } from 'vitest';

// ── DPUse Framework
import { findStoreErrorId } from '@dpuse/dpuse-shared';
import type { RetrieveRecordsChunk, RetrieveRecordsSummary, StoreRecord } from '@dpuse/dpuse-shared';

// ── Local Framework
import { Connector } from '@/index';

// ── Mocks ────────────────────────────────────────────────────────────────────────────────────────────────────────────

// The shared reader library is loaded from its URL in the app. Here the helper that builds a connector says what the
// library holds.
const readerShared = vi.hoisted((): { current: object } => ({ current: {} }));
vi.mock('@dpuse/dpuse-shared', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    loadReaderShared: vi.fn(() => Promise.resolve(readerShared.current))
}));

// ── Constants ────────────────────────────────────────────────────────────────────────────────────────────────────────

const DAY = 86_400_000;
const PREVIEW_OPTIONS = {
    canReuseBytes: false,
    chunkSize: undefined,
    dataFormatId: undefined,
    encodingId: undefined,
    extension: undefined,
    mimeType: undefined,
    parserId: undefined,
    valueDelimiterId: undefined
};
const QUERY_OPTIONS = { aggregates: [], columnConfigs: [], filters: [], groupColumnIndexes: [], limit: 1, offset: 0, path: 'sales', sorts: [] };
const READ_OPTIONS = { chunkSize: 2, dataFormatId: 'unknown' as const, encodingId: undefined, parserId: undefined, valueDelimiterId: undefined };

// ── State ────────────────────────────────────────────────────────────────────────────────────────────────────────────

const sqlite3 = await sqlite3InitModule();

// ── Tests ────────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Connector', () => {
    it('stops a load when its request is aborted, keeping the earlier one', async () => {
        const connector = new Connector({} as never, []);
        connector.poolUtility = { isPaused: (): boolean => true } as never;
        connector.databases.set('default', new sqlite3.oo1.DB(':memory:'));
        Object.assign(connector, { loadSqlite: () => Promise.resolve(sqlite3) }); // The module the database was opened with, which Node cannot load from the connector's own folder.
        const abortController = new AbortController();
        abortController.abort(new Error('Aborted.'));
        const loadOptions = { columnConfigs: [{ dataSubtypeId: undefined, dataTypeId: 'numeric' as const, label: { en: 'Value' } }], path: 'sales' };

        await expect(connector.loadObjectRecords({ ...loadOptions, signal: abortController.signal }, yieldChunks([[[1]]]))).rejects.toThrow('Aborted.');
        await expect(connector.dropObject({ path: 'sales' })).resolves.toBeUndefined(); // The earlier state, with no table, is kept.
    });

    it('refuses store actions until the store is open', async () => {
        const connector = new Connector({} as never, []);
        const queryOptions = { aggregates: [], columnConfigs: [], filters: [], groupColumnIndexes: [], limit: 1, offset: 0, path: 'sales', sorts: [] };

        await expect(connector.queryRecords(queryOptions)).rejects.toThrow('The store is not open.');
        await expect(connector.dropObject({ path: 'sales' })).rejects.toThrow('The store is not open.');
    });

    it('opens a database named in the path on first use, growing the pool when it is full, and keeps the default for a bare name', async () => {
        const openedPaths: string[] = [];
        const addCapacity = vi.fn(() => Promise.resolve(8));
        // The pool keeps databases in the browser's private file system, so in-memory databases stand in for them.
        const poolUtility = {
            addCapacity,
            getCapacity: (): number => 6,
            getFileCount: (): number => 6,
            isPaused: (): boolean => true,
            OpfsSAHPoolDb: class extends sqlite3.oo1.DB {
                constructor(path: string) {
                    super(':memory:');
                    openedPaths.push(path);
                }
            }
        };
        const connector = new Connector({} as never, []);
        connector.poolUtility = poolUtility as never;
        connector.databases.set('default', new sqlite3.oo1.DB(':memory:'));
        const queryOptions = { aggregates: [], columnConfigs: [], filters: [], groupColumnIndexes: [], limit: 1, offset: 0, sorts: [] };

        await expect(connector.queryRecords({ ...queryOptions, path: '/sales/orders' })).rejects.toThrow("'orders' has not been loaded.");
        await expect(connector.queryRecords({ ...queryOptions, path: '/sales/returns' })).rejects.toThrow("'returns' has not been loaded.");
        await expect(connector.queryRecords({ ...queryOptions, path: 'orders' })).rejects.toThrow("'orders' has not been loaded.");

        expect(openedPaths).toEqual(['/sales.sqlite3']);
        expect(addCapacity).toHaveBeenCalledWith(2);
        await connector.closeStore();
        expect(connector.databases.size).toBe(0);
    });

    it('closes without error when the store was never opened', async () => {
        await expect(new Connector({} as never, []).closeStore()).resolves.toBeUndefined();
    });

    it('waits for a close still releasing the lock before opening, so the lock is free', async () => {
        const connector = new Connector({} as never, []);
        const release = Promise.withResolvers<undefined>();
        connector.releaseLock = () => release.promise;
        const startStore = vi.fn(() => Promise.resolve({ storeStateId: 'ready' as const }));
        Object.assign(connector, { startStore });

        const closing = connector.closeStore();
        const opening = connector.openStore();
        await Promise.resolve();
        expect(startStore).not.toHaveBeenCalled();
        release.resolve(undefined);

        await expect(opening).resolves.toEqual({ storeStateId: 'ready' });
        await closing;
        expect(startStore).toHaveBeenCalledOnce();
    });

    it('reports a table that has not been loaded, so the app can offer to load it', async () => {
        const { connector } = constructReadingConnector();

        const notLoadedError = await captureError(() => connector.queryRecords(QUERY_OPTIONS));

        expect(findStoreErrorId(notLoadedError)).toBe('notLoaded');
    });

    describe('another tab', () => {
        it('takes the store over from the tab holding it, which closes its store to free the files', async () => {
            const { connector: holdingConnector, pool: holdingPool } = constructOpeningConnector();
            const { connector: takingConnector } = constructOpeningConnector();
            await expect(holdingConnector.openStore()).resolves.toEqual({ storeStateId: 'ready' });

            await expect(takingConnector.openStore()).resolves.toEqual({ storeStateId: 'heldElsewhere' });
            await expect(takingConnector.openStore({ takeOver: true })).resolves.toEqual({ storeStateId: 'ready' });

            await vi.waitFor(() => {
                expect(holdingConnector.databases.size).toBe(0);
            });
            expect(holdingPool.pauseVfs).toHaveBeenCalledOnce(); // Pausing closes the pool's files.
            const heldElsewhereError = await captureError(() => holdingConnector.queryRecords(QUERY_OPTIONS));
            expect(findStoreErrorId(heldElsewhereError)).toBe('heldElsewhere'); // Every later request says so, rather than that the store is not open.
            await takingConnector.closeStore();
        });

        it('waits for files the other tab still holds, and keeps the pool if a start fails', async () => {
            const { connector, sqlite } = constructOpeningConnector();
            sqlite.installOpfsSAHPoolVfs.mockRejectedValueOnce(constructFileHeldError()).mockRejectedValueOnce(constructFileHeldError());

            await expect(connector.openStore()).resolves.toEqual({ storeStateId: 'ready' });

            expect(sqlite.installOpfsSAHPoolVfs).toHaveBeenCalledTimes(3);
            expect(sqlite.installOpfsSAHPoolVfs).toHaveBeenCalledWith(expect.objectContaining({ forceReinitIfPreviouslyFailed: true, preserveOnInitFailure: true }));
            await connector.closeStore();
        });

        it('fails with a clear message when the files stay held', async () => {
            vi.useFakeTimers();
            const { connector, sqlite } = constructOpeningConnector();
            sqlite.installOpfsSAHPoolVfs.mockRejectedValue(constructFileHeldError());

            const opening = connector.openStore();
            const failure = expect(opening).rejects.toThrow('The store is still held by another tab or window. Close it there, or restart the browser.');
            await vi.runAllTimersAsync();

            await failure;
            vi.useRealTimers();
        });
    });

    it('opens the store once for requests that arrive together', async () => {
        const connector = new Connector({} as never, []);
        const startStore = vi.fn(() => Promise.resolve({ storeStateId: 'ready' as const }));
        Object.assign(connector, { startStore });

        await Promise.all([connector.openStore(), connector.openStore()]);

        expect(startStore).toHaveBeenCalledOnce();
    });

    describe('listNodes', () => {
        it('lists each database, the default one included, as a folder at the top', async () => {
            const connector = constructListingConnector({ '/default.sqlite3': ['orders'], '/sales.sqlite3': ['returns', 'invoices'], '/empty.sqlite3': [] });

            const result = await connector.listNodes({ folderPath: '' });

            expect(result).toEqual({ cursor: undefined, connectionNodeConfigs: expect.any(Array) as unknown, isMore: false, totalCount: 3 });
            expect(result.connectionNodeConfigs.map(({ childCount, folderPath, id, name, typeId }) => ({ childCount, folderPath, id, name, typeId }))).toEqual([
                { childCount: 1, folderPath: '', id: 'default', name: 'default', typeId: 'folder' },
                { childCount: 0, folderPath: '', id: 'empty', name: 'empty', typeId: 'folder' },
                { childCount: 2, folderPath: '', id: 'sales', name: 'sales', typeId: 'folder' }
            ]);
        });

        it("lists the default database's tables at a path that reaches the same table as its bare name", async () => {
            const connector = constructListingConnector({ '/default.sqlite3': ['orders'] });
            const queryOptions = { aggregates: [], columnConfigs: [], filters: [], groupColumnIndexes: [], limit: 1, offset: 0, sorts: [] };

            const result = await connector.listNodes({ folderPath: '/default' });

            expect(result.connectionNodeConfigs).toEqual([expect.objectContaining({ folderPath: '/default', id: '/default/orders', name: 'orders', typeId: 'object' })]);
            await expect(connector.queryRecords({ ...queryOptions, path: '/default/orders' })).resolves.toEqual({ records: [], totalCount: 0 });
            await expect(connector.queryRecords({ ...queryOptions, path: 'orders' })).resolves.toEqual({ records: [], totalCount: 0 });
        });

        it("lists a database's tables, each identified by its path", async () => {
            const connector = constructListingConnector({ '/default.sqlite3': [], '/sales.sqlite3': ['returns', 'invoices'] });

            const result = await connector.listNodes({ folderPath: '/sales' });

            expect(result.connectionNodeConfigs).toEqual([
                expect.objectContaining({ extension: undefined, folderPath: '/sales', id: '/sales/invoices', label: 'invoices', name: 'invoices', typeId: 'object' }),
                expect.objectContaining({ extension: undefined, folderPath: '/sales', id: '/sales/returns', label: 'returns', name: 'returns', typeId: 'object' })
            ]);
            expect(result.totalCount).toBe(2);
        });

        it('lists only the empty default database in a new store', async () => {
            const connector = constructListingConnector({ '/default.sqlite3': [] });

            const result = await connector.listNodes({ folderPath: '' });

            expect(result.connectionNodeConfigs).toEqual([expect.objectContaining({ childCount: 0, id: 'default', typeId: 'folder' })]);
            expect(result.totalCount).toBe(1);
        });

        it('refuses a database with no file, without creating one', async () => {
            const connector = constructListingConnector({ '/default.sqlite3': [] });

            await expect(connector.listNodes({ folderPath: '/missing' })).rejects.toThrow("Database 'missing' does not exist.");
            expect(connector.databases.has('missing')).toBe(false);
        });

        it('refuses a folder path that does not name one database', async () => {
            const connector = constructListingConnector({ '/default.sqlite3': [] });

            await expect(connector.listNodes({ folderPath: '/sales/returns' })).rejects.toThrow("Encountered invalid folder path '/sales/returns'.");
        });

        it('opens a closed store before listing it', async () => {
            const connector = constructListingConnector({ '/default.sqlite3': ['orders'] });
            const { databases, poolUtility } = connector;
            connector.databases = new Map();
            connector.poolUtility = undefined;
            const openStore = vi.spyOn(connector, 'openStore').mockImplementation(() => {
                connector.databases = databases;
                connector.poolUtility = poolUtility;
                return Promise.resolve({ storeStateId: 'ready' });
            });

            const result = await connector.listNodes({ folderPath: '/default' });

            expect(openStore).toHaveBeenCalledOnce();
            expect(result.connectionNodeConfigs).toEqual([expect.objectContaining({ id: '/default/orders' })]);
        });

        it.each([
            { message: 'The store is open in another tab or window.', storeStateId: 'heldElsewhere' as const },
            { message: 'This browser gives no storage to keep the store in, as in some private windows.', storeStateId: 'unavailable' as const }
        ])('refuses to list when the store cannot be opened because it is $storeStateId', async ({ message, storeStateId }) => {
            const connector = new Connector({} as never, []);
            vi.spyOn(connector, 'openStore').mockResolvedValue({ storeStateId });

            await expect(connector.listNodes({ folderPath: '' })).rejects.toThrow(message);
        });
    });

    describe('findObject', () => {
        it('gives back the path of a table that is there, in the default database or another', async () => {
            const connector = constructListingConnector({ '/default.sqlite3': ['orders'], '/sales.sqlite3': ['returns'] });

            await expect(connector.findObject({ id: '/default/orders' })).resolves.toEqual({ path: '/default/orders' });
            await expect(connector.findObject({ id: '/sales/returns' })).resolves.toEqual({ path: '/sales/returns' });
        });

        it('throws for a table or database that is not there, without creating the database', async () => {
            const connector = constructListingConnector({ '/default.sqlite3': [] });

            await expect(connector.findObject({ id: '/default/missing' })).rejects.toThrow("Object '/default/missing' not found.");
            await expect(connector.findObject({ id: '/missing/orders' })).rejects.toThrow("Object '/missing/orders' not found.");
            expect(connector.databases.has('missing')).toBe(false);
        });
    });

    describe('previewObject', () => {
        it('hands the sample and the types the table was created with to type inference, and reads it as a table', async () => {
            const { connector, inferDataTypes } = constructReadingConnector();
            connector.databases.get('default')?.exec(`CREATE TABLE events (c0 INTEGER, c1 DATE, c2 BOOLEAN, c3 TEXT); INSERT INTO events VALUES (1, 19786, 1, 'Ann'), (2, NULL, 0, 'Bo')`);

            const result = await connector.previewObject({ ...PREVIEW_OPTIONS, path: '/default/events' });

            expect(inferDataTypes).toHaveBeenCalledWith(
                [
                    ['1', new Date(19_786 * DAY).toISOString(), 'true', 'Ann'],
                    ['2', null, 'false', 'Bo']
                ],
                false,
                [
                    { dataSubtypeId: 'integer', dataTypeId: 'numeric', label: undefined, name: 'c0' },
                    { dataSubtypeId: 'date', dataTypeId: 'temporal', label: undefined, name: 'c1' },
                    { dataSubtypeId: undefined, dataTypeId: 'boolean', label: undefined, name: 'c2' },
                    { dataSubtypeId: undefined, dataTypeId: 'string', label: undefined, name: 'c3' }
                ],
                true // The sample is the whole table.
            );
            expect(result.contentAuditConfig).toEqual(expect.objectContaining({ byteCount: 0, columns: ['inferred'], isComplete: true, recordCount: 2 }));
            expect(result.readingConfig).toEqual(expect.objectContaining({ dataFormatId: 'unknown', hasHeaders: false, isDeclared: true }));
            expect(result.sampleConfig).toEqual(expect.objectContaining({ hasHeaders: false, text: undefined }));
        });

        it('fails with a clear message for a table that is not there', async () => {
            const { connector } = constructReadingConnector();

            await expect(connector.previewObject({ ...PREVIEW_OPTIONS, path: '/default/missing' })).rejects.toThrow("'/default/missing' does not exist.");
        });
    });

    describe('auditObjectContent', () => {
        it('audits every record a chunk at a time against the types the table was created with', async () => {
            const { auditRecords, connector, constructColumnAuditor } = constructReadingConnector();
            connector.databases.get('default')?.exec('CREATE TABLE amounts (c0 INTEGER); INSERT INTO amounts VALUES (1), (2), (3)');
            const chunk = vi.fn();

            const result = await connector.auditObjectContent({ ...READ_OPTIONS, byteLimit: undefined, hasHeaders: false, path: 'amounts', stopSignal: undefined, supportsTransferableStreams: false }, chunk);

            expect(constructColumnAuditor).toHaveBeenCalledWith(false, [{ dataSubtypeId: 'integer', dataTypeId: 'numeric', label: undefined, name: 'c0' }]);
            expect(auditRecords.mock.calls).toEqual([[[['1'], ['2']]], [[['3']]]]);
            expect(chunk.mock.calls).toEqual([
                [2, 0, 3],
                [1, 0, 3]
            ]); // Each with the table's total record count, counted before the read.
            expect(result).toEqual({ contentAuditConfig: expect.objectContaining({ columns: ['audited'], isComplete: true, recordCount: 3 }) as unknown, hasHeaders: false });
        });

        it('stops when asked, keeping what it has audited', async () => {
            const { connector } = constructReadingConnector();
            connector.databases.get('default')?.exec('CREATE TABLE amounts (c0 INTEGER); INSERT INTO amounts VALUES (1), (2), (3)');
            const stopController = new AbortController();
            stopController.abort();

            const result = await connector.auditObjectContent(
                { ...READ_OPTIONS, byteLimit: undefined, hasHeaders: false, path: 'amounts', stopSignal: stopController.signal, supportsTransferableStreams: false },
                vi.fn()
            );

            expect(result.contentAuditConfig).toEqual(expect.objectContaining({ isComplete: false, recordCount: 0 }));
        });
    });

    describe('retrieveRecords', () => {
        it('hands over every record typed, a chunk at a time, then the count', async () => {
            const { connector } = constructReadingConnector();
            connector.databases.get('default')?.exec('CREATE TABLE amounts (c0 INTEGER); INSERT INTO amounts VALUES (1), (2), (3)');

            const { chunks, summary } = await collectRetrieval(connector.retrieveRecords({ ...READ_OPTIONS, path: '/default/amounts' }));

            expect(chunks).toEqual([[[1], [2]], [[3]]]);
            expect(summary).toEqual({ recordCount: 3 });
        });

        it("gives the table's total record count with every chunk, counted before the read", async () => {
            const { connector } = constructReadingConnector();
            connector.databases.get('default')?.exec('CREATE TABLE amounts (c0 INTEGER); INSERT INTO amounts VALUES (1), (2), (3)');
            const retrieval = connector.retrieveRecords({ ...READ_OPTIONS, path: '/default/amounts' });

            const first = await retrieval.next();
            const second = await retrieval.next();
            await retrieval.return({ recordCount: 0 });

            expect(first.value).toEqual({ records: [[1], [2]], totalRecordCount: 3, typeId: 'storeRecordArray' });
            expect(second.value).toEqual({ records: [[3]], totalRecordCount: 3, typeId: 'storeRecordArray' });
        });

        it('stops when its request is aborted', async () => {
            const { connector } = constructReadingConnector();
            connector.databases.get('default')?.exec('CREATE TABLE amounts (c0 INTEGER); INSERT INTO amounts VALUES (1), (2), (3)');
            const abortController = new AbortController();
            abortController.abort(new Error('Aborted.'));

            await expect(collectRetrieval(connector.retrieveRecords({ ...READ_OPTIONS, path: 'amounts', signal: abortController.signal }))).rejects.toThrow('Aborted.');
        });
    });
});

// ── Helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────

// The pool keeps databases in the browser's private file system, so in-memory databases holding the tables given stand in
// for its files. A journal file sits beside one database, as it does while a change is saved.
function constructListingConnector(tableNamesByFilePath: Record<string, string[]>): Connector {
    const databasesByFilePath = new Map(
        Object.entries(tableNamesByFilePath).map(([filePath, tableNames]) => {
            const database = new sqlite3.oo1.DB(':memory:');
            for (const tableName of tableNames) database.exec(`CREATE TABLE "${tableName}" (c0 INTEGER)`);
            return [filePath, database];
        })
    );
    const poolUtility = {
        getFileNames: (): string[] => [...databasesByFilePath.keys(), '/sales.sqlite3-journal'],
        OpfsSAHPoolDb: function (filePath: string) {
            return databasesByFilePath.get(filePath);
        }
    };
    const connector = new Connector({} as never, []);
    connector.poolUtility = poolUtility as never;
    connector.databases.set('default', databasesByFilePath.get('/default.sqlite3') as never);
    return connector;
}

// A connector whose SQLite stands in for one with a private file system, so the store can be opened and closed in Node.
// The lock is Node's own, which the tabs share as browser tabs do.
function constructOpeningConnector(): {
    connector: Connector;
    pool: { isPaused: () => boolean; OpfsSAHPoolDb: () => { close: () => void }; pauseVfs: ReturnType<typeof vi.fn> };
    sqlite: { installOpfsSAHPoolVfs: ReturnType<typeof vi.fn> };
} {
    const pool = {
        isPaused: (): boolean => false,
        OpfsSAHPoolDb: function () {
            return { close: vi.fn() };
        },
        pauseVfs: vi.fn()
    };
    const sqlite = { installOpfsSAHPoolVfs: vi.fn(() => Promise.resolve(pool)) };
    const connector = new Connector({} as never, []);
    Object.assign(connector, { loadSqlite: () => Promise.resolve(sqlite) });
    return { connector, pool, sqlite };
}

async function captureError(action: () => Promise<unknown>): Promise<unknown> {
    try {
        await action();
    } catch (error) {
        return error;
    }
    return undefined;
}

// The error a browser gives for a file another tab or worker still has open.
function constructFileHeldError(): Error {
    return new DOMException('Access Handles cannot be created if there is another open Access Handle.', 'NoModificationAllowedError');
}

async function* yieldChunks(chunks: StoreRecord[][]): AsyncGenerator<StoreRecord[]> {
    for (const chunk of chunks) {
        await Promise.resolve();
        yield chunk;
    }
}

// A store with an empty default database, and type inference and an auditor that record what they are handed.
function constructReadingConnector(): {
    auditRecords: ReturnType<typeof vi.fn>;
    connector: Connector;
    constructColumnAuditor: ReturnType<typeof vi.fn>;
    inferDataTypes: ReturnType<typeof vi.fn>;
} {
    const auditRecords = vi.fn();
    const constructColumnAuditor = vi.fn(() => ({ auditRecords, completeAudit: () => ({ columnConfigs: ['audited'], hasHeaders: false }) }));
    const inferDataTypes = vi.fn(() => ({ columnConfigs: ['inferred'], hasHeaders: false }));
    readerShared.current = { constructColumnAuditor, inferDataTypes };
    const connector = constructListingConnector({ '/default.sqlite3': [] });
    return { auditRecords, connector, constructColumnAuditor, inferDataTypes };
}

async function collectRetrieval(retrieval: AsyncGenerator<RetrieveRecordsChunk, RetrieveRecordsSummary>): Promise<{ chunks: StoreRecord[][]; summary: RetrieveRecordsSummary }> {
    const chunks: StoreRecord[][] = [];
    for (;;) {
        const next = await retrieval.next();
        if (next.done === true) return { chunks, summary: next.value };
        if (next.value.typeId === 'storeRecordArray') chunks.push(next.value.records); // A store hands over the records it holds, already typed.
    }
}
