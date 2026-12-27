import type { Project } from "../types";
import { auditReadyMemoryBlob, auditReadyMemoryDocsUrl, auditReadyMemoryRepoUrl, sidnProjectUrl } from "../shared";

// The software page of Audit-Ready Memory: what it is, how to install it, a first example, the demo, and its status.
// The question, the design, the checks, and what is open are on the research page (audit-ready-memory-research.ts).
// The example uses only calls that release 0.0.2 and the main branch both have; it was run against both, and the
// output in the text is what it printed.
const example = [
  "~~~python",
  "from audit_ready_memory import Memory, Message",
  "",
  'with Memory("./memory-db") as memory:',
  "    note = memory.add_message(",
  '        Message(speaker="anna", content="the pump is broken, call me on 06 0000 0000")',
  "    )",
  "    memory.add_message(",
  '        Message(speaker="ben", content="a mechanic will look at the pump")',
  "    )",
  "",
  '    _, hits = memory.recall("pump")',
  "    print([hit.seq for hit in hits])",
  "",
  "    memory.delete(",
  "        (note.id,),",
  '        reason="anna asked to remove her phone number",',
  '        requested_by="anna",',
  "    )",
  '    _, hits = memory.recall("pump")',
  "    print([hit.seq for hit in hits])",
  "",
  "    removal = memory.replay().deleted[note.id]",
  "    print(removal.seq, removal.reason)",
  '    print(len(memory), "events")',
  "~~~",
].join("\n");

export const auditReadyMemory: Project = {
  slug: "audit-ready-memory",
  title: "Audit-Ready Memory",
  editorialPage: {
    layout: "editorial",
    linksHeading: "Docs and code.",
    sections: [
      {
        id: "what",
        navLabel: "What it is",
        eyebrow: "What it is",
        title: "A memory for AI agents that keeps a log.",
        body: [
          "Audit-Ready Memory is a Python library. It keeps an AI agent's memory as an append-only log of events in an embedded [ArcadeDB](/software/arcadedb) database, on your own machine, with no server. Every write, every read, and every removal is an event. So you can see what the memory held, what a model was shown, and what was removed, when, and why.",
          "There are four kinds of event: a message (one turn of a conversation), a document (text that someone brought), a recall (a search, with the items it returned), and a deletion (a tombstone with a required reason). A deleted item never reaches a model's context again, but it stays in the log.",
          "The [research page](/research/audit-ready-memory) explains the design, how it is checked, and what is still open. The library is open source under the [MIT license](https://github.com/humemai/audit-ready-memory/blob/main/LICENSE).",
        ],
      },
      {
        id: "install",
        navLabel: "Install",
        eyebrow: "Install",
        title: "Add it with uv.",
        body: [
          "It needs Python 3.11 or newer. The database is embedded, so there is no server to run. It is no longer published to [PyPI](https://pypi.org/project/audit-ready-memory/): the project there is archived and holds only 0.0.2, from 14 August 2026. Add it from the repository:",
          "~~~bash\nuv add git+https://github.com/humemai/audit-ready-memory\n~~~",
          "That adds the main branch, which has more than 0.0.2: the memory stored as a graph, keep times that searches obey, and read-only Cypher queries. To run the demo or the tests, work from a clone:",
          "~~~bash\ngit clone https://github.com/humemai/audit-ready-memory\ncd audit-ready-memory\nuv sync\n~~~",
          "The main branch cannot open a database written by 0.0.2, and there is no migration. The API works but is not frozen, so pin a commit with `--rev` if you depend on it.",
        ],
      },
      {
        id: "example",
        navLabel: "Example",
        eyebrow: "Example",
        title: "Write, search, delete, replay.",
        body: [
          example,
          "That prints `[0, 1]`, then `[1]`, then `3 anna asked to remove her phone number`, then `5 events`. The first search finds both messages. After the deletion, the search no longer returns Anna's message, and the replay names the tombstone that removed it (event 3) with its reason. Both searches are in the log too, so it holds five events. The database engine also prints its own log lines.",
          `\`memory.events()\` reads the whole history, by kind, conversation, or \`seq\` range, and \`memory.replay(up_to_seq=n)\` rebuilds the state as it stood after event \`n\`. On the main branch, \`memory.expire()\` records what has passed its keep time, and \`memory.query()\` runs read-only [Cypher](https://opencypher.org/), for example to find every read that used one item. [The API reference](${auditReadyMemoryBlob("docs/reference/api.md")}) lists every call.`,
        ],
      },
      {
        id: "demo",
        navLabel: "Demo",
        eyebrow: "Demo",
        title: "A demo app to try it.",
        body: [
          "A [Streamlit](https://streamlit.io/) app shows a small group that chats with each other and with an AI assistant, and shares documents, on top of the memory. You can then check what the assistant was shown and what was removed and why, and move a replay slider back in time. It comes with two made-up examples to load.",
          `It runs from a clone, and [the demo guide](${auditReadyMemoryBlob("docs/guide/demo.md")}) gives the command. Without an [OpenRouter](https://openrouter.ai/) key it still runs: browsing, the audit log, replay, and deletion all work, and only the AI chat is off. With a key, the memory stays on your machine, but the text it recalls for the chat is sent to OpenRouter.`,
        ],
      },
      {
        id: "status",
        navLabel: "Status",
        eyebrow: "Status",
        title: "Released, on the main branch, and not yet.",
        body: [
          "**Released.** 0.0.2, from 14 August 2026: the append-only log, replay, tombstone deletion, keyword search, and an optional assistant. Its PyPI project is now archived, and later releases are not published there.",
          `**Main branch.** The graph, keep times, read-only Cypher, a benchmark set with a documented input and output, timed on one machine against limits set beforehand ([the results](/research/audit-ready-memory#measured)), and [a hosting guide](${auditReadyMemoryBlob("docs/guide/hosting.md")}) for running the demo on a server. Not released yet ([the changelog](${auditReadyMemoryBlob("CHANGELOG.md")})).`,
          "**Tested.** [GitHub Actions](https://github.com/humemai/audit-ready-memory/actions) runs the tests, the benchmark set, and the examples on Python 3.11 and 3.14 for every push and pull request.",
          `**Limits.** A deletion hides an item from every read but does not erase it from disk. Search matches words only. One process writes at a time. There is no encryption on disk, and the log is not tamper-evident. [The limitations](${auditReadyMemoryBlob("docs/guide/limitations.md")}) say more.`,
        ],
      },
    ],
  },
  summary:
    "A Python library that keeps an AI agent's memory as a local log of events you can read, replay, and delete from. It comes with a demo app.",
  image: {
    src: "/images/projects/project-audit-ready-memory.png",
    alt: "Illustration of six rounded blocks in two rows, joined in order by one rose line that ends in a rose dot, standing for a memory kept as a log of events in order.",
  },
  funding: "Funded by SIDN Fund",
  sponsor: {
    name: "SIDN Fund",
    href: sidnProjectUrl,
    logoSrc: "/partners/sidn-fund-wordmark.png",
    logoAlt: "SIDN Fund wordmark",
  },
  problem: "",
  solution: "",
  acknowledgements: {
    text: "Audit-Ready Memory is funded by",
    link: {
      label: "SIDN Fund",
      href: sidnProjectUrl,
    },
    trailingText:
      "as a public-interest effort to make AI memory infrastructure more inspectable, accountable, and practical to govern.",
  },
  links: [
    { label: "Docs", href: auditReadyMemoryDocsUrl },
    { label: "Audit-Ready Memory repository", href: auditReadyMemoryRepoUrl },
    { label: "Audit-Ready Memory research page", href: "/research/audit-ready-memory" },
  ],
};
