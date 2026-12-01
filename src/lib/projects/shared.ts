export const sidnProjectUrl =
  "https://www.sidnfonds.nl/projecten/audit-ready-local-ai-memory-for-public-interest-use";

export const auditReadyMemoryRepoUrl = "https://github.com/humemai/audit-ready-memory";
export const auditReadyMemoryDocsUrl = "https://docs.humem.ai/audit-ready-memory/latest/";
// A file on the main branch of the audit-ready-memory repository. The docs site serves release 0.0.2, which has no
// benchmark or demo guide yet, so the pages link the main-branch files they describe.
export const auditReadyMemoryBlob = (path: string) => `${auditReadyMemoryRepoUrl}/blob/main/${path}`;

export const hybridIntelligenceUrl = "https://www.hybrid-intelligence-centre.nl/";

export const arcadeDbUpstreamRepoUrl = "https://github.com/ArcadeData/arcadedb";
export const arcadeDbEngineDocsUrl = "https://docs.arcadedb.com/arcadedb/";
export const arcadeDbRepoUrl = "https://github.com/ArcadeData/arcadedb-python";
export const arcadeDbDocsUrl = "https://docs.arcadedb.com/arcadedb-python/";
export const dbbenchRepoUrl = "https://github.com/humemai/mmdbbench";
export const dbbenchIssuesUrl = "https://github.com/humemai/mmdbbench/issues";
export const dbbenchDocsUrl = "https://docs.humem.ai/mmdbbench/";
export const dbbenchMethodologyUrl = "https://docs.humem.ai/mmdbbench/latest/methodology/";
export const dbbenchEnginesUrl = "https://docs.humem.ai/mmdbbench/latest/engines/";

export const tiervecRepoUrl = "https://github.com/humemai/tiervec";
export const tiervecDocsUrl = "https://docs.humem.ai/tiervec/";
// A file or folder on the main branch of the tiervec repository, for the evidence pages and result folders the pages link.
export const tiervecBlob = (path: string) => `${tiervecRepoUrl}/blob/main/${path}`;
export const tiervecTree = (path: string) => `${tiervecRepoUrl}/tree/main/${path}`;

export const humemdbRepoUrl = "https://github.com/humemai/humemdb";
export const humemdbDocsUrl = "https://docs.humem.ai/humemdb/";
export const humemdbBlob = (path: string) => `${humemdbRepoUrl}/blob/main/${path}`;
