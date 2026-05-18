"use strict";
/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.forceInstallMessage = exports.stateContentsFile = exports.stateFile = exports.root = void 0;
exports.collectInputFiles = collectInputFiles;
exports.computeState = computeState;
exports.computeContents = computeContents;
exports.readSavedState = readSavedState;
exports.isUpToDate = isUpToDate;
exports.readSavedContents = readSavedContents;
const crypto = __importStar(require("crypto"));
const fs = __importStar(require("fs"));
const path_1 = __importDefault(require("path"));
const dirs_ts_1 = require("./dirs.ts");
exports.root = fs.realpathSync.native(path_1.default.dirname(path_1.default.dirname(import.meta.dirname)));
exports.stateFile = path_1.default.join(exports.root, 'node_modules', '.postinstall-state');
exports.stateContentsFile = path_1.default.join(exports.root, 'node_modules', '.postinstall-state-contents');
exports.forceInstallMessage = 'Run \x1b[36mnode build/npm/fast-install.ts --force\x1b[0m to force a full install.';
function collectInputFiles() {
    const files = [];
    for (const dir of dirs_ts_1.dirs) {
        const base = dir === '' ? exports.root : path_1.default.join(exports.root, dir);
        for (const file of ['package.json', 'package-lock.json', '.npmrc']) {
            const filePath = path_1.default.join(base, file);
            if (fs.existsSync(filePath)) {
                files.push(filePath);
            }
        }
    }
    files.push(path_1.default.join(exports.root, '.nvmrc'));
    return files;
}
const packageJsonRelevantKeys = new Set([
    'name',
    'dependencies',
    'devDependencies',
    'optionalDependencies',
    'peerDependencies',
    'peerDependenciesMeta',
    'overrides',
    'engines',
    'workspaces',
    'bundledDependencies',
    'bundleDependencies',
]);
const packageLockJsonIgnoredKeys = new Set(['version']);
function normalizeFileContent(filePath) {
    const raw = fs.readFileSync(filePath, 'utf8');
    const basename = path_1.default.basename(filePath);
    if (basename === 'package.json') {
        const json = JSON.parse(raw);
        const filtered = {};
        for (const key of packageJsonRelevantKeys) {
            // eslint-disable-next-line local/code-no-in-operator
            if (key in json) {
                filtered[key] = json[key];
            }
        }
        return JSON.stringify(filtered, null, '\t') + '\n';
    }
    if (basename === 'package-lock.json') {
        const json = JSON.parse(raw);
        for (const key of packageLockJsonIgnoredKeys) {
            delete json[key];
        }
        if (json.packages?.['']) {
            for (const key of packageLockJsonIgnoredKeys) {
                delete json.packages[''][key];
            }
        }
        return JSON.stringify(json, null, '\t') + '\n';
    }
    return raw;
}
function hashContent(content) {
    const hash = crypto.createHash('sha256');
    hash.update(content);
    return hash.digest('hex');
}
function computeState(options) {
    const fileHashes = {};
    for (const filePath of collectInputFiles()) {
        const key = path_1.default.relative(exports.root, filePath);
        try {
            fileHashes[key] = hashContent(normalizeFileContent(filePath));
        }
        catch {
            // file may not be readable
        }
    }
    return { nodeVersion: options?.ignoreNodeVersion ? '' : process.versions.node, fileHashes };
}
function computeContents() {
    const fileContents = {};
    for (const filePath of collectInputFiles()) {
        try {
            fileContents[path_1.default.relative(exports.root, filePath)] = normalizeFileContent(filePath);
        }
        catch {
            // file may not be readable
        }
    }
    return fileContents;
}
function readSavedState() {
    try {
        const { nodeVersion, fileHashes } = JSON.parse(fs.readFileSync(exports.stateFile, 'utf8'));
        return { nodeVersion, fileHashes };
    }
    catch {
        return undefined;
    }
}
function isUpToDate() {
    const saved = readSavedState();
    if (!saved) {
        return false;
    }
    const current = computeState();
    return saved.nodeVersion === current.nodeVersion
        && JSON.stringify(saved.fileHashes) === JSON.stringify(current.fileHashes);
}
function readSavedContents() {
    try {
        return JSON.parse(fs.readFileSync(exports.stateContentsFile, 'utf8'));
    }
    catch {
        return undefined;
    }
}
// When run directly, output state as JSON for tooling (e.g. the vscode-extras extension).
if (import.meta.filename === process.argv[1]) {
    const args = new Set(process.argv.slice(2));
    if (args.has('--normalize-file')) {
        const filePath = process.argv[process.argv.indexOf('--normalize-file') + 1];
        if (!filePath) {
            process.exit(1);
        }
        process.stdout.write(normalizeFileContent(filePath));
    }
    else {
        const ignoreNodeVersion = args.has('--ignore-node-version');
        const current = computeState({ ignoreNodeVersion });
        const saved = readSavedState();
        console.log(JSON.stringify({
            root: exports.root,
            stateContentsFile: exports.stateContentsFile,
            current,
            saved: saved && ignoreNodeVersion ? { nodeVersion: '', fileHashes: saved.fileHashes } : saved,
            files: [...collectInputFiles(), exports.stateFile],
        }));
    }
}
