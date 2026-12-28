import type { Project } from "../types";
import { humemdbDocsUrl, humemdbRepoUrl } from "../shared";

// The software page of HumemDB: what it is, how to install it, an example, how to share a file, and what the latest
// release does. The research is on humemdb.ts. The text follows the documentation of release 0.10.0. The first two
// Python blocks are one program, and the block about the server is another. Both were run on 0.9.0 from PyPI, and
// each comment under a print is what it printed.
const docs = (page: string) => `${humemdbDocsUrl}latest/${page}/`;

export const humemdbSoftware: Project = {
  slug: "humemdb-software",
  title: "HumemDB",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Docs, code, and research.",
    sections: [
      {
        id: "what",
        navLabel: "What it is",
        eyebrow: "What it is",
        title: "A database inside your program, for an agent's memory.",
        body: [
          "HumemDB is an embedded database: it runs inside your Python or Rust program, and there is no server to start unless you want one. It keeps everything in one [SQLite](https://sqlite.org/) file, and it answers two languages over the same tables, SQL and [Cypher](https://opencypher.org/), the language for questions about a graph.",
          "An agent's memory needs several kinds of data at once: facts in tables, links between people and things, notes to search by their words, and embeddings to search by their meaning. HumemDB holds all of them in the same file and changes them in the same transactions, so they cannot drift apart.",
          "HumemDB ships its own SQLite, and the Python package has [DuckDB](https://duckdb.org/) inside too. SQLite runs every write. A heavy read, such as a sum over a whole table, can run on a DuckDB copy that HumemDB keeps beside the file. HumemDB picks the engine itself, and only where the answer is SQLite's answer.",
        ],
      },
      {
        id: "install",
        navLabel: "Install",
        eyebrow: "Install",
        title: "Install it and ask in SQL and Cypher.",
        body: [
          "~~~bash\nuv add humemdb\n~~~",
          "The package is [on PyPI](https://pypi.org/project/humemdb/) for Python 3.11 and later on Linux, macOS (Apple silicon), and Windows, with nothing to compile. The Rust crates are not on crates.io: [build them from source](https://docs.humem.ai/humemdb/latest/install/).",
          "A table is a node label, and a table whose key is two references is a relationship. You write rows with SQL and ask for paths with Cypher, on one connection.",
          `~~~python
import humemdb

conn = humemdb.connect("memory.db")
conn.executescript("""
    CREATE TABLE person(id INTEGER PRIMARY KEY, name TEXT);
    CREATE TABLE knows(
        src INTEGER REFERENCES person(id),
        dst INTEGER REFERENCES person(id),
        PRIMARY KEY (src, dst)
    );
""")

with conn.transaction():
    people = [("Ada",), ("Grace",)]
    conn.executemany("INSERT INTO person(name) VALUES (?)", people)
    conn.execute("INSERT INTO knows VALUES (1, 2)")

friends = conn.cypher("""
    MATCH (a:person)-[:knows]->(b:person)
    RETURN a.name AS a, b.name AS b
""")
print(friends.data())
# [{'a': 'Ada', 'b': 'Grace'}]
~~~`,
        ],
      },
      {
        id: "search",
        navLabel: "Search",
        eyebrow: "Search",
        title: "Search by words and by meaning.",
        body: [
          "Both kinds of search are built in, and no extension is loaded. Keyword search uses SQLite's [FTS5](https://www.sqlite.org/fts5.html). Vector search uses a graph index built with Microsoft's [DiskANN](https://github.com/microsoft/DiskANN) crates, and every write keeps it current. The program goes on:",
          `~~~python
conn.executescript("""
    CREATE TABLE note(
        id INTEGER PRIMARY KEY, owner TEXT, body TEXT, embedding BLOB
    );
    INSERT INTO note(owner, body, embedding) VALUES
        ('ada', 'likes green tea', vector_from_json('[1.0, 0.0]')),
        ('ada', 'takes the night train', vector_from_json('[0.0, 1.0]')),
        ('bob', 'likes black tea', vector_from_json('[0.9, 0.1]'));
    CREATE VECTOR INDEX note_embedding ON note(embedding)
        WITH (metric = 'cosine');
""")
conn.cypher("""
    CREATE FULLTEXT INDEX note_body IF NOT EXISTS
    FOR (n:note) ON EACH [n.body]
""")

near = conn.execute("""
    SELECT body FROM note WHERE owner = ?
    ORDER BY vector_distance(embedding, ?, 'cosine') LIMIT 1
""", ("ada", "[0.9, 0.2]"))
print(near.fetchall())
# [('likes green tea',)]

words = conn.cypher("""
    CALL db.index.fulltext.queryNodes('note_body', 'trains') YIELD node
    RETURN node.body AS body
""")
print(words.data())
# [{'body': 'takes the night train'}]
~~~`,
          `A vector search over a large table reads a small part of the rows, so it is approximate and can miss one. An index can also keep its vectors at half the size. [The documentation](${docs("cypher")}#exact-or-approximate) says when a search is exact.`,
        ],
      },
      {
        id: "share",
        navLabel: "Share",
        eyebrow: "Share",
        title: "Let several programs and agents share one file.",
        body: [
          "One command starts a small server for a file. It listens on your own machine and prints the token that a program needs to connect.",
          "~~~bash\nuv run humemdb serve memory.db\n~~~",
          "In Python, give `connect` the server's address where you gave it a file. `execute` and `cypher` stay the same, and `batch` runs several statements as one transaction.",
          `~~~python
import humemdb

# HUMEMDB_TOKEN holds the token of the server
conn = humemdb.connect("http://127.0.0.1:8080")
print(conn.cypher("MATCH (p:person) RETURN p.name AS name").data())
# [{'name': 'Ada'}, {'name': 'Grace'}]
~~~`,
          `To [import a file](${docs("server")}#import-a-file), call \`conn.import_file\` on the client. It sends the contents to the server, so the file can stay on your machine. Both ends need version 0.10.0 or later.`,
          `Other languages use HTTP with JSON. Agents such as Claude Code and Codex connect through [MCP](https://modelcontextprotocol.io/), and a second token lets an agent read and never write. For clients such as [Claude Desktop](${docs("server")}#claude-desktop), \`humemdb mcp\` passes messages between standard input and output and the running server.`,
          `The server also comes as a container and as a program without Python. [The server's documentation](${docs("server")}) has the setup for each.`,
        ],
      },
      {
        id: "agents",
        navLabel: "Agents",
        eyebrow: "Agents",
        title: "Keep an agent's memory beside your tables.",
        body: [
          "Each Python integration runs inside your program. Install the extra for the framework you use.",
          `In [LangGraph](${docs("langgraph")}), a checkpointer saves the state of one thread. A store saves memories that other threads can use. Give both the same file name to keep them together. Install with \`uv add "humemdb[langgraph]"\`.`,
          `In [LangChain](${docs("langchain")}), keep documents, metadata, and embeddings together. Search by vector or combine text and vector search. Install with \`uv add "humemdb[langchain]"\`.`,
          `In [CrewAI](${docs("crewai")}), save a crew's memories and the embeddings CrewAI supplies. Install with \`uv add "humemdb[crewai]"\` on Python 3.11 through 3.13.`,
        ],
      },
      {
        id: "status",
        navLabel: "Status",
        eyebrow: "Status",
        title: "An early release.",
        body: [
          "The latest release is 0.10.0. HumemDB is young, and its API will still change. Read [the changes](https://github.com/humemai/humemdb/blob/main/CHANGELOG.md) before you upgrade.",
          `Its Cypher is a part of the language: reads, \`CREATE\`, \`MERGE\`, \`SET\`, \`REMOVE\`, \`DELETE\`, and the commands for tables, indexes, and constraints. Anything else is refused, and the message names what to do about it. [Cypher support](${docs("cypher")}) lists what runs, and [Limits](${docs("limits")}) says what the database does not do.`,
          "A HumemDB file is a normal SQLite file. You can open an existing SQLite database with HumemDB, and other programs can read a HumemDB file, but only HumemDB should write to it. Writes run one at a time.",
          "How we decided all this, and how the answers are checked, is on the [HumemDB research page](/research/humemdb).",
        ],
      },
    ],
  },
  summary:
    "An embedded database for agent memory: SQL and Cypher over one SQLite file, with keyword and vector search built in. Install it with uv, no server needed.",
  image: {
    src: "/images/projects/project-humemdb.png",
    alt: "Illustration of a grid of squares joined by one line to a small diamond-shaped graph with one rose node, standing for graph queries over a table.",
  },
  problem: "",
  solution: "",
  links: [
    { label: "Docs", href: humemdbDocsUrl },
    { label: "HumemDB repository", href: humemdbRepoUrl },
    { label: "HumemDB on PyPI", href: "https://pypi.org/project/humemdb/" },
    { label: "HumemDB research page", href: "/research/humemdb" },
  ],
};
