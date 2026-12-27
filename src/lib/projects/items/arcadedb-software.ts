import type { Project } from "../types";
import { arcadeDbEngineDocsUrl, arcadeDbUpstreamRepoUrl } from "../shared";

// The Software page of the ArcadeDB engine: how to run the official server. The package for Python is arcadedb-python-software.ts; the engine paper is on the Research page (arcadedb.ts); the benchmarks are in MMDBBench (dbbench.ts).
export const arcadeDbSoftware: Project = {
  slug: "arcadedb-software",
  title: "ArcadeDB",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Docs and code.",
    sections: [
      {
        id: "what",
        navLabel: "What it is",
        eyebrow: "What it is",
        title: "One engine for several kinds of data.",
        body: [
          "ArcadeDB is a multi-model database. Documents, graphs, vectors, time series, key/value and full-text search live in one engine, on the same storage and the same write-ahead log. You do not run a separate system for each kind of data and write glue between them.",
          "You can ask it questions in [SQL](https://docs.arcadedb.com/arcadedb/reference/sql/sql-introduction) or [openCypher](https://docs.arcadedb.com/arcadedb/reference/cypher/cypher-introduction), and the official server also speaks [GraphQL](https://docs.arcadedb.com/arcadedb/reference/graphql/graphql), [the MongoDB query language](https://docs.arcadedb.com/arcadedb/reference/mongodb-ql/mongo) and [Redis commands](https://docs.arcadedb.com/arcadedb/reference/redis-ql/redis). A write that touches documents, edges and vectors is one transaction.",
          "You can run it two ways, and it is the same engine in both. As a server, other processes and machines reach it over HTTP or a database protocol. Choose the server when more than one process or machine needs the data, when you need replication, failover or TLS, or when you work from another language. Embedded, it runs inside your own process with no service to start. Choose that for notebooks, tests, single-node services and agent tooling: [ArcadeDB in Python](/software/arcadedb-python) is the package for it.",
        ],
      },
      {
        id: "server",
        navLabel: "Server",
        eyebrow: "Server",
        title: "Run the official server.",
        body: [
          "The official server comes from [arcadedb.com](https://arcadedb.com/). You can install it from a binary download, with [Docker](https://docs.arcadedb.com/arcadedb/how-to/operations/docker), or on [Kubernetes](https://docs.arcadedb.com/arcadedb/how-to/operations/kubernetes). With Docker it is one command. Without a tag Docker pulls `latest`, which is the development build; for production, pin a release tag from [Docker Hub](https://hub.docker.com/r/arcadedata/arcadedb/tags).",
          '~~~bash\ndocker run -d --name arcadedb -p 2480:2480 \\\n  --env ARCADEDB_SETTINGS="-Darcadedb.server.rootPassword=playwithdata" \\\n  arcadedata/arcadedb\n~~~',
          "Pick your own password. The user is `root`. Pass server settings in `ARCADEDB_SETTINGS`, not `JAVA_OPTS`, which would drop the image's garbage-collector setting. Studio, the web interface for running queries and browsing your data, opens at `http://localhost:2480`. The [HTTP API](https://docs.arcadedb.com/arcadedb/reference/http-api/http) is on the same port, so you can create a database with curl.",
          "~~~bash\ncurl -u root:playwithdata -H 'Content-Type: application/json' \\\n  -d '{\"command\": \"create database mydb\"}' \\\n  http://localhost:2480/api/v1/server\n~~~",
        ],
      },
      {
        id: "query",
        navLabel: "Query",
        eyebrow: "Query",
        title: "Ask it in SQL or openCypher.",
        body: [
          "Schema and queries are SQL or openCypher. You send them to one HTTP endpoint, with the database name in the URL and the language in the body.",
          '~~~bash\ncurl -u root:playwithdata -H \'Content-Type: application/json\' \\\n  -d \'{"language": "sql", "command": "CREATE DOCUMENT TYPE Note"}\' \\\n  http://localhost:2480/api/v1/command/mydb\n~~~',
          "Graphs are property graphs. You declare vertex and edge types, then connect vertices that already exist. These statements are SQL, so send each one the same way.",
          "~~~sql\nCREATE VERTEX TYPE Person\nCREATE EDGE TYPE Knows\nINSERT INTO Person SET name = 'Alice'\nINSERT INTO Person SET name = 'Bob'\nCREATE EDGE Knows\n  FROM (SELECT FROM Person WHERE name = 'Alice')\n  TO (SELECT FROM Person WHERE name = 'Bob')\n~~~",
          "If either end matches nothing, no edge is created and there is no error, so check what the subqueries return. An edge type is two-way by default. Declare it `UNIDIRECTIONAL` only when you never query it from the target. You can traverse with SQL or with openCypher, and a query can take parameters.",
          '~~~bash\ncurl -u root:playwithdata -H \'Content-Type: application/json\' \\\n  -d \'{"language": "opencypher", "command": "MATCH (p:Person {name: $n})-[:Knows]->(f:Person) RETURN f.name", "params": {"n": "Alice"}}\' \\\n  http://localhost:2480/api/v1/command/mydb\n~~~',
          'The answer is in the `result` array, here `[{"f.name": "Bob"}]`.',
        ],
      },
      {
        id: "vectors",
        navLabel: "Vectors",
        eyebrow: "Vectors",
        title: "Store embeddings and search them.",
        body: [
          "You bring the embeddings, from any model. A vector index is created in SQL, and the search is a SQL function, so it combines with filters and graph traversals in the same query.",
          '~~~sql\nCREATE VERTEX TYPE Doc\nCREATE PROPERTY Doc.text STRING\nCREATE PROPERTY Doc.embedding ARRAY_OF_FLOATS\nCREATE INDEX ON Doc (embedding) LSM_VECTOR\n  METADATA {"dimensions": 3, "similarity": "COSINE"}\nINSERT INTO Doc SET text = \'a\', embedding = [0.9, 0.1, 0.0]\n~~~',
          "The search takes the index, the query vector and how many neighbors you want. `expand` turns the answer into rows, each a `Doc` with its `distance`.",
          "~~~sql\nSELECT expand(vector.neighbors('Doc[embedding]', [0.9, 0.1, 0.0], 2))\n~~~",
          "The number of dimensions must match your embeddings. The index is built with [JVector](https://github.com/datastax/jvector). The search beam trades recall against speed, so set it for the recall you need. Over HTTP, pass a vector as a parameter with a colon (`:q`, with the value in `params`); `$q` does not work there. [The docs](https://docs.arcadedb.com/arcadedb/how-to/data-modeling/vector-embeddings) also cover quantization, INT8 storage and sparse vectors.",
        ],
      },
      {
        id: "timeseries",
        navLabel: "Time series",
        eyebrow: "Time series",
        title: "Samples with tags and fields.",
        body: [
          "A [time series type](https://docs.arcadedb.com/arcadedb/concepts/timeseries) has a timestamp, tags for the low-cardinality labels, and numeric fields. You create it in SQL.",
          "~~~sql\nCREATE TIMESERIES TYPE Reading TIMESTAMP ts\n  TAGS (sensor STRING) FIELDS (value DOUBLE)\n~~~",
          "You can write samples with plain SQL, or in bulk over HTTP with [InfluxDB line protocol](https://docs.influxdata.com/influxdb/v2/reference/syntax/line-protocol/), one sample per line. The write answers `204 No Content`, and `precision` takes `ns` (the default), `us`, `ms` or `s`.",
          "~~~bash\ncurl -u root:playwithdata -X POST \\\n  'http://localhost:2480/api/v1/ts/mydb/write?precision=s' \\\n  -H 'Content-Type: text/plain' \\\n  --data-binary 'Reading,sensor=s1 value=1.0 1700000000'\n~~~",
          "Queries are SQL, with `ts.timeBucket()` to group samples into buckets such as hours.",
          "~~~sql\nSELECT ts.timeBucket('1h', ts) AS hour, avg(value) AS avg_value, count(*) AS n\nFROM Reading\nGROUP BY hour\nORDER BY hour\n~~~",
          "If your main query is an hourly aggregate, create the type with `COMPACTION_INTERVAL 1 HOURS`.",
        ],
      },
      {
        id: "connect",
        navLabel: "Connect",
        eyebrow: "Connect",
        title: "Use the tools you already have.",
        body: [
          "Besides HTTP, the server speaks the PostgreSQL wire protocol and Neo4j Bolt, so existing drivers work. Each is a plugin that you turn on in `ARCADEDB_SETTINGS`. It also speaks Redis, MongoDB and [gRPC](https://docs.arcadedb.com/arcadedb/reference/grpc-api). For PostgreSQL, publish port 5432 and add the plugin.",
          '~~~bash\ndocker run --rm -p 2480:2480 -p 5432:5432 \\\n  --env ARCADEDB_SETTINGS="-Darcadedb.server.rootPassword=playwithdata \\\n  -Darcadedb.server.plugins=Postgres:com.arcadedb.postgres.PostgresProtocolPlugin" \\\n  arcadedata/arcadedb\n~~~',
          "Create the database as above, then connect with `psql`. See [the PostgreSQL page](https://docs.arcadedb.com/arcadedb/how-to/connectivity/postgres).",
          '~~~bash\nexport PGPASSWORD=playwithdata\npsql -h localhost -p 5432 -U root -d mydb \\\n  -c "CREATE VERTEX TYPE Person" \\\n  -c "CREATE VERTEX Person SET name = \'Alice\', age = 30" \\\n  -c "CREATE VERTEX Person SET name = \'Bob\', age = 25"\npsql -h localhost -p 5432 -U root -d mydb \\\n  -c "SELECT name, age FROM Person ORDER BY age DESC"\n~~~',
          "~~~text\n name  | age\n-------+-----\n Alice |  30\n Bob   |  25\n(2 rows)\n~~~",
          "openCypher works over the same connection with a `{cypher}` prefix.",
          '~~~bash\npsql -h localhost -p 5432 -U root -d mydb \\\n  -c "{cypher}MATCH (p:Person) RETURN p.name AS name ORDER BY name"\n~~~',
          "For Bolt, publish port 7687 and add the Bolt plugin. The image does not expose 7687 by itself, so the `-p` is required. See [the Bolt page](https://docs.arcadedb.com/arcadedb/how-to/connectivity/bolt).",
          '~~~bash\ndocker run --rm -p 2480:2480 -p 7687:7687 \\\n  --env ARCADEDB_SETTINGS="-Darcadedb.server.rootPassword=playwithdata \\\n  -Darcadedb.server.plugins=Bolt:com.arcadedb.bolt.BoltProtocolPlugin" \\\n  arcadedata/arcadedb\n~~~',
          '~~~python\nfrom neo4j import GraphDatabase\n\ndriver = GraphDatabase.driver("bolt://localhost:7687", auth=("root", "playwithdata"))\nwith driver.session(database="mydb") as session:\n    session.run("CREATE (:Person {name: \'Alice\', age: 30})-[:KNOWS]->(:Person {name: \'Bob\', age: 25})").consume()\n    result = session.run(\n        "MATCH (a:Person)-[:KNOWS]->(b:Person) WHERE a.age >= $min_age RETURN a.name AS a, b.name AS b",\n        min_age=25,\n    )\n    for record in result:\n        print(record["a"], "knows", record["b"])\ndriver.close()\n~~~',
          "That prints `Alice knows Bob`. To run both protocols in one server, list both plugins in `-Darcadedb.server.plugins`, separated by a comma:",
          "~~~text\n-Darcadedb.server.plugins=Postgres:com.arcadedb.postgres.PostgresProtocolPlugin,Bolt:com.arcadedb.bolt.BoltProtocolPlugin\n~~~",
        ],
      },
      {
        id: "operate",
        navLabel: "Operate",
        eyebrow: "Operate",
        title: "Import, back up, replicate.",
        body: [
          "[`IMPORT DATABASE`](https://docs.arcadedb.com/arcadedb/how-to/migration/importer) loads CSV, XML, RDF, Neo4j exports and ArcadeDB backups, and `EXPORT DATABASE` writes one. This creates a database called `openbeer` from the docs' sample dataset.",
          "~~~bash\ncurl -u root:playwithdata -H 'Content-Type: application/json' \\\n  -d '{\"command\": \"import database openbeer https://github.com/ArcadeData/arcadedb-datasets/raw/main/orientdb/OpenBeer.gz\"}' \\\n  http://localhost:2480/api/v1/server\n~~~",
          "Create indexes after a big load where you can. A file import resolves paths against the server root, so an export written to `exports/` is read back with `file://exports/...`.",
          "A [backup](https://docs.arcadedb.com/arcadedb/how-to/operations/backup) is a SQL command. Give it a bare file name. The file lands in `/home/arcadedb/backups/<database>/` inside the container. See [the SQL admin page](https://docs.arcadedb.com/arcadedb/reference/sql/sql-database-admin).",
          '~~~bash\ncurl -u root:playwithdata -H \'Content-Type: application/json\' \\\n  -d \'{"language": "sql", "command": "BACKUP DATABASE \'"\'"\'mydb-backup.zip\'"\'"\'"}\' \\\n  http://localhost:2480/api/v1/command/mydb\n~~~',
          "For replication and failover, ArcadeDB's high availability uses [Raft](https://raft.github.io/). The Quick Start in the docs starts a three-node cluster with three settings: `arcadedb.ha.enabled`, `arcadedb.ha.serverList` and a unique `arcadedb.server.name`. See [high availability](https://docs.arcadedb.com/arcadedb/how-to/operations/ha).",
        ],
      },
      {
        id: "humemai",
        navLabel: "HumemAI",
        eyebrow: "HumemAI",
        title: "What we do.",
        body: [
          "We send fixes to the engine: [issue reports](https://github.com/ArcadeData/arcadedb/issues?q=is%3Aissue+author%3Atae898) with a Java reproducer and measurements, and [merged pull requests](https://github.com/ArcadeData/arcadedb/pulls?q=is%3Apr+is%3Amerged+author%3Atae898) for the vector index, query and storage speed, openCypher and the server.",
          "We also maintain [ArcadeDB in Python](/software/arcadedb-python) and run [MMDBBench](/research/mmdbbench), an open benchmark of ArcadeDB against other engines. The [research page](/research/arcadedb) covers the engine itself.",
        ],
      },
    ],
  },
  summary:
    "A database that keeps documents, graphs, vectors, and time series in one engine. Run the official server with one Docker command, and open Studio in your browser.",
  image: {
    src: "/images/projects/project-arcadedb.png",
    alt: "Illustration of a document, a triangle graph, vector arrows and a stepped time-series line in one frame around a rose circle at the center, standing for one engine that holds four kinds of data.",
  },
  problem: "",
  solution: "",
  links: [
    { label: "Docs", href: arcadeDbEngineDocsUrl },
    { label: "ArcadeDB engine", href: arcadeDbUpstreamRepoUrl },
    { label: "ArcadeDB website", href: "https://arcadedb.com/" },
    { label: "ArcadeDB in Python software page", href: "/software/arcadedb-python" },
  ],
};
