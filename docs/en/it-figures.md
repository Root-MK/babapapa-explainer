# IT figures: how to explain IT, architecture and system design

This guide is for explainers about software, cloud and architecture: how a request finds its way, why there is a cache, what a queue solves, where the secrets live and how code reaches production. It is written for people and for the `explainer` skill.

See them in use:

- [`explainers/it-byggeklodser`](../../explainers/it-byggeklodser/story.yaml) (Danish): every figure and element, category by category, with its name underneath. Use it as a visual reference.
- [`explainers/systemdesign`](../../explainers/systemdesign/story.yaml) (Danish): a whole web shop put together (DNS, Front Door, WAF, VNet, containers, cache, database, queue, function, Key Vault, pipeline and a review checklist).

## The recipe

1. **Find the journey.** Write the path data takes as a sentence: "browser → Front Door → WAF → load balancer → container → cache → database". Each arrow becomes a `flow`, and each hop one or two steps.
2. **One thing per step.** A step switches on one flow, shows one new figure or changes one expression. If the step's text answers "why is this here?", it is good.
3. **Zones first.** Boundaries (region, VNet, subnet, trust boundary) are `zone` elements. They go first in `figures`, so they lie at the back, and they appear in the first step.
4. **Connect with anchors.** Every IT figure has `left`, `right`, `top` and `bottom`. Write `points: [lb.out1, c0.left]` and `route: horizontal`. Never work out coordinates.
5. **Hide wires until they are used.** Give every flow `flyd: 0, show: 0`, and switch it on with `{flyd: 1, show: 1}`. Otherwise grey pipes cover everything from the first step.
6. **Let the faces tell it.** Database, cache, container, function, microservice, firewall, bot and bug have faces. An overloaded database is `worried`, a blocked attacker `angry` and a new container `excited`.
7. **Check and look.** `bp tjek <name>`, `bp tjek <name> mobil` and `bp ark <name> stor`. Look especially for flows crossing figures and text in tables.

## The figures

The English name is what you write in an English story; the Danish name works too.

### Network and edge (`netvaerk`)

| figure | Danish name | what it is | extra anchors | face | motion |
|---|---|---|---|---|---|
| `api_gateway` | `api_gateway` | API gateway such as Azure API Management or Kong: a toll booth with a barrier that checks keys and quotas. The barrier goes up with pose foldet and down with stille. | – | – | foldet (barrier up), stille (down) |
| `cdn` | `cdn` | CDN (content delivery network): a globe with edge locations around it that keep copies close to users. | – | – | – |
| `dns` | `dns` | DNS: a signpost that translates a name into an IP address (app.example → 10.0.0.4). | – | – | – |
| `front_door` | `frontdoor` | Global entry point at the edge of the network such as Azure Front Door or CloudFront: a gate in an arch with a globe above it. Routes traffic to the nearest region. | globus | – | – |
| `internet` | `internetsky` | The internet: a big blue cloud with www. Use it as "the rest of the world" outside your system. | – | – | – |
| `load_balancer` | `loadbalancer` | Load balancer such as Azure Load Balancer or Application Gateway: a box that spreads traffic over several servers. | ud1, ud2, ud3 | – | – |
| `network_switch` | `netswitch` | Network switch: a long flat box with ports and lights where the servers plug in. | – | – | – |
| `router` | `router` | Router or Wi-Fi router: a flat box with antennas and blinking lights. Forwards packets between networks. | – | – | – |
| `vpn` | `vpn` | VPN or private connection such as Azure VPN Gateway or ExpressRoute: a tunnel with a padlock in front. Encrypted traffic between office and cloud. | – | – | – |
| `webhook` | `webhook` | Webhook: a hook that calls another system when something happens (such as a push to GitHub or a payment). | – | – | – |

### Security and identity (`sikkerhed`)

| figure | Danish name | what it is | extra anchors | face | motion |
|---|---|---|---|---|---|
| `certificate` | `certifikat` | Certificate (TLS/SSL): a document with a red seal and ribbons. Proves a server is who it claims to be. | – | – | – |
| `firewall` | `firewall` | Firewall such as Azure Firewall or an NSG: a brick wall with flames and a face. Stops traffic the rules do not allow. | – | yes | – |
| `identity` | `identitet` | Identity and sign-in such as Microsoft Entra ID, Okta or OAuth: an ID card with a photo, name and roles. | – | – | – |
| `lock` | `laas` | Padlock: encryption, TLS/HTTPS, locked access. | – | – | – |
| `key` | `noegle` | Key: an API key, access key, secret or encryption key. | – | – | – |
| `key_vault` | `noegleboks` | Vault for secrets such as Azure Key Vault or HashiCorp Vault: a safe with a dial (spins in pose arbejd) and a key on top. | – | – | arbejd (the dial spins) |
| `token` | `token` | Access token such as a JWT: a ticket in three coloured parts (header, payload, signature) sent with every call. | – | – | – |
| `waf` | `waf` | Web Application Firewall (WAF), for example in Application Gateway or Front Door: a shield with </> that stops attacks like SQL injection. | – | – | – |

### Clients, compute and AI (`it`)

| figure | Danish name | what it is | extra anchors | face | motion |
|---|---|---|---|---|---|
| `ai_model` | `ai_model` | AI model or language model (LLM) such as Azure OpenAI or Claude: a purple square with a small neural network and a spark. | – | – | – |
| `api` | `api` | API or endpoint (REST, GraphQL): a socket plate with { } and API. The place other systems plug into. | – | – | – |
| `bot` | `bot` | Chatbot or AI agent: a small robot with an antenna and a face. Put a glow at the antenna anchor to make it blink. | antenne | yes | – |
| `browser` | `browser` | Web browser with tabs, an address bar and a page: the frontend, web app or SPA as the user sees it. Anchor skaerm is the middle of the page. | skaerm | – | – |
| `container` | `container` | Container (such as Docker or Azure Container Apps): an orange shipping container with ribs and a face. The same package runs the same everywhere. | – | yes | – |
| `desktop` | `desktop` | Desktop computer with a screen, stand and keyboard: a client, workstation or developer machine. | skaerm | – | – |
| `function` | `funktion` | Serverless function such as Azure Functions or AWS Lambda: a yellow ball with a lightning bolt and a face between curly brackets. Runs only when something happens. | – | yes | – |
| `gpu` | `gpu` | Graphics card (GPU) for AI training and computation: a card with two fans (spin in pose koer) and gold contacts. | – | – | koer (the fans) |
| `iot` | `iot` | IoT device or sensor (for example with Azure IoT Hub): a small box with a display, an antenna and a signal. | antenne | – | – |
| `cluster` | `klynge` | Container cluster such as Kubernetes/AKS: a control plane at the top steering three nodes on a shared platform. | – | – | – |
| `microservice` | `mikrotjeneste` | Microservice or backend service: a green hexagon with a face and a gear that spins in pose koer or arbejd. | – | yes | koer, arbejd (the gear spins) |
| `pod` | `pod` | Kubernetes pod: a capsule holding two small containers that share network and storage. | – | – | – |
| `gear` | `tandhjul` | Gear: configuration, settings, a running process. Spins in pose koer or arbejd. | – | – | koer, arbejd |
| `vm` | `vm` | Virtual machine (VM) such as an Azure VM or EC2: a server inside a frame, showing it runs on shared hardware. | – | – | – |
| `web_app` | `webapp` | Web app or web server such as Azure App Service or Static Web Apps: a blue server with a browser window on its front. | – | – | – |

### Data and messaging (`data`)

| figure | Danish name | what it is | extra anchors | face | motion |
|---|---|---|---|---|---|
| `backup` | `backup` | Backup and restore: a hard drive with a circular arrow around it. Snapshots, geo-redundancy, restore. | – | – | – |
| `message` | `besked` | A message or event as an envelope with a red seal: a request, an event or an email. Small, so it can travel along a route (along). | – | – | – |
| `cache` | `cache` | In-memory cache such as Redis: a small orange cylinder with a lightning bolt and a face. Fast, but forgets on restart. | – | yes | – |
| `sql_database` | `database` | Database (SQL), such as Azure SQL, PostgreSQL or SQL Server: a blue cylinder with platters and a face. | – | yes | – |
| `data_warehouse` | `datavarehus` | Data warehouse and analytics such as Synapse, Fabric, Databricks or BigQuery: a warehouse with a bar chart on its front. | – | – | – |
| `event_bus` | `eventbus` | Event bus or topic such as Azure Event Grid, Event Hubs or Kafka: one event in, fanned out to many subscribers. | ud1, ud2, ud3 | – | – |
| `file` | `fil` | A file or document (configuration, log file, CSV, YAML) with a folded corner and lines of text. | – | – | – |
| `queue` | `koe` | Message queue such as Azure Service Bus, Storage Queue, RabbitMQ or SQS: a see-through tube with envelopes in order. | – | – | – |
| `blob_storage` | `lager` | Blob/object storage such as Azure Storage or S3: a blue crate full of files, images and videos. | – | – | – |
| `document_db` | `nosql` | Document database (NoSQL) such as Cosmos DB or MongoDB: a stack of JSON documents with { } on a purple base. | – | – | – |
| `search` | `soeg` | Search index such as Azure AI Search or Elasticsearch: a document with a magnifying glass. | – | – | – |

### Development and operations (`drift`)

| figure | Danish name | what it is | extra anchors | face | motion |
|---|---|---|---|---|---|
| `alarm` | `alarm` | Alarm or notification: a bell with a red badge. Give it effect shake when something goes wrong. | – | – | – |
| `book` | `bog` | Documentation, runbook or wiki: an open book with text and a bookmark. | – | – | – |
| `bug` | `bug` | A bug in the code: a red beetle with spots and a face. Give it expression angry or surprised, and catch it with a test. | – | yes | – |
| `monitoring` | `dashboard` | Monitoring and dashboard such as Azure Monitor, Application Insights or Grafana: a screen with a line chart, bars and a gauge. | skaerm | – | – |
| `feature_flag` | `featureflag` | Feature flag: a flag on a pole with a switch in its base. Turn a feature on and off without deploying again. | – | – | – |
| `git_repo` | `git` | Code repository such as Git, GitHub or Azure Repos: a folder with a branch that splits off and is merged back. | – | – | – |
| `package` | `pakke` | Package or build artifact: a cardboard box with tape and a label (container image, npm/NuGet package, release). | – | – | – |
| `pipeline` | `pipeline` | CI/CD pipeline such as GitHub Actions or Azure DevOps: a conveyor belt carrying code from build to test to deployment. The rollers turn in pose koer. | – | – | koer (the rollers) |
| `terminal` | `terminal` | Terminal or command line: a dark window with a prompt and commands. Use the element kode for real text. | skaerm | – | – |
| `clock` | `ur` | Clock: time, latency, timeouts or scheduled jobs (cron). The hands spin in pose koer or arbejd. | – | – | koer, arbejd (the hands) |

Also: `datacenter` (buildings) for a region or data centre; its fans spin in `koer`. `server`, `laptop`, `phone`, `chip` and `monitor` fit in too. The people (`person`, `person2`, `teen`, `engineer`, `teacher` ...) are users, developers and operators. `payment_card` and `shopping_cart` are good for domain examples such as a web shop.

**Anchors:** all have `top`, `left`, `right` and `bottom` (the middle of each side). Figures with a face also have `mouth` (speech bubbles). `load_balancer` and `event_bus` have `out1`, `out2` and `out3` to spread to three receivers. `browser`, `desktop`, `terminal` and `dashboard` have `screen`. `front_door` has `globe`, and `bot` and `iot` have `antenna` (put a `glow` there).

**Scale:** the figures are drawn for `scale: 1` at 1600 × 900. Five figures in a row need about 300 units apart at scale 0.8-1.1. Wide figures (`pipeline`, `datacenter`, `queue`, `internet`, `api_gateway`) are 200-280 wide. `message` and `key` are small and can be 1.2-1.5.

## The elements for systems

| element | use | main parameters |
|---|---|---|
| `zone` | boundaries: region, VNet, subnet, resource group, Kubernetes cluster, trust boundary | `w`, `h`, `title`, `color` (such as kemi, data4, atomNa, metal2), `fill` (0-1), `dashed`, `show` |
| `code` | configuration, Dockerfile, Bicep/Terraform, SQL, commands and logs | `title` (file name), `lines`, `highlight: [n]`, `show` types it in, `w`, `size` |
| `flow` | traffic and data: `form: pakke` for requests and messages, `prik` for reads, `pil` for direction | `points` with anchors, `route: horizontal` or `elbow`, `flyd`, `show`, `fart` |
| `arrow` | dependencies and "calls" (static) | `from`, `to` with anchors, `bend`, `dashed: true` for asynchronous |
| `ring` | highlight a figure (`label: blocked`) | `at: waf`, `r`, `color` |
| `counter`, `gauge` | metrics: calls per second, latency, error rate, CPU | `value: "=expression"`, `unit`, `label` |
| `table` | review checklist, comparing services | `columns`, `rows` (text with a comma in quotes) |
| `compare` | before/after architecture, monolith vs microservices | `titles`, `left`, `right`, `highlight` |
| `curve`, `bars` | load over time, costs | see the catalog |

## Patterns

### The request's journey

```yaml
figures:
  - {id: web, figure: browser, x: 200, y: 600}
  - {id: fd, figure: front_door, x: 620, y: 640}
  - {id: app, figure: web_app, x: 1040, y: 620}
  - {id: db, figure: database, x: 1400, y: 640}
  - {id: f1, element: flow, points: [web.right, fd.left], route: horizontal, form: pakke, flyd: 0, show: 0}
  - {id: f2, element: flow, points: [fd.right, app.left], route: horizontal, form: pakke, flyd: 0, show: 0}
  - {id: f3, element: flow, points: [app.right, db.left], route: horizontal, form: prik, flyd: 0, show: 0}
steps:
  - text: The browser sends the call to Front Door.
    f1: {flyd: 1, show: 1}
  - text: Front Door passes it on to the app in the nearest region.
    f2: {flyd: 1, show: 1}
  - text: The app reads data from the database.
    f3: {flyd: 1, show: 1}
    db: {expression: happy}
```

### Scaling behind a load balancer

`repeat` makes identical copies (`c0`, `c1`, `c2`), and `out1`-`out3` spread to them. A slider can drive the number in the text:

```yaml
variables: {users: 2000}
compute: {containers: "max(2, ceil(users / 800))"}
figures:
  - {id: lb, figure: load_balancer, x: 200, y: 600}
  - {id: c, figure: container, x: 640, y: 470, scale: 0.85, repeat: {count: 3, dy: 130}}
  - {id: t0, element: flow, points: [lb.out1, c0.left], route: horizontal, form: pakke, flyd: 0, show: 0}
  - {id: t1, element: flow, points: [lb.out2, c1.left], route: horizontal, form: pakke, flyd: 0, show: 0}
  - {id: t2, element: flow, points: [lb.out3, c2.left], route: horizontal, form: pakke, flyd: 0, show: 0}
steps:
  - text: "With {fmt(users)} users we need {containers} containers."
    widget: {type: slider, var: users, min: 200, max: 8000, step: 200, label: Users}
    t0: {flyd: 1, show: 1}
    t1: {flyd: 1, show: 1}
    t2: {flyd: 1, show: 1}
```

### A cache in front of the database

Show the hit rate as a number that follows a slider (`counter` with `value: "=db_calls"`), and give the database the expression `worried` when the hit rate is low. See scene 3 of `systemdesign`.

### Asynchronous with a queue and a function

`queue` has `left` (in) and `right` (out). A `message` can glide across the queue by changing `x` from step to step, and `function` wakes up (`enter: scale`, `expression: excited`) when there is work. For events with many receivers, use `event_bus` and `out1`-`out3`.

### Secrets and identity

Show the bad version first with `code` (a password in the configuration, `highlight: [1]`). Change the line in the next step (`cfg: {lines: [...]}`), and show `identity` → `token` → `key_vault` with `arrow`. `key_vault: {pose: arbejd}` spins the dial.

### Boundaries and zero trust

Nest zones, such as a region with a VNet and two subnets. Put a `firewall` or `waf` on the boundary, and highlight what is blocked with `ring` (`color: data1, label: blocked`). A `bug` with `expression: angry` makes a fine attacker.

### From code to production

`git_repo` → `pipeline` (`pose: koer`) → `package` → `cluster` or `datacenter`. A `bug` with `effect: shake` stops the pipeline (`pose: stille`). `dashboard` and `alarm` (`effect: shake`) show monitoring and rollback.

### Reviews and decisions

A `table` with the columns quality, solution and question works as a checklist. `compare` shows two architectures side by side, and a `quiz` at the end checks understanding.

## Layout

- The world is 1600 × 900. With `caption: top`, y 380-880 is free. Two rows of figures at about y 450 and 760 (the feet) work well.
- Keep flows horizontal (`route: horizontal`) and put connected figures at the same height, so the pipes are straight.
- Zones need 40-60 units of air around the figures. The title tab sits at the top left, so do not put a figure right there.
- The camera can zoom in on a detail (`camera: {x, y, zoom: 1.3}`), but check that figures at the side do not end up under the text card.
- Many alike (replicas, nodes, partitions): `repeat` with `dx` or `dy`, and hit them all with `c*: {...}`.

## Pitfalls

- **Commas in table cells and lists:** `[Availability, "What happens when one dies?"]`. Without quotes it becomes two cells (`table` reports an error).
- **Curly brackets in `code`:** `{expressions}` are filled in, so JSON is written `{{` and `}}`.
- **Indentation in `code`** is kept (leading spaces).
- **Ids and figure names:** the id `db` and the figure `database` are two things. Ids are used in steps, figure names in `figure:`.

## Something missing?

Make the figure with the `figur` skill in your project's `figures/`. Stick to the style: flat shapes, the skin's colour keys, the anchors `venstre`/`hoejre`/`top`/`bund` and preferably a face on "actors". Use `bp figurark <name>` to see it in both skins.
