# Agent-benchmark

Benchmarket måler, hvor meget det koster en agent at lave en explainer med skills og motor. Hvor mange tokens går der? Hvor mange runder build, tjek og kontaktark kræver det? Og bliver resultatet rent? Det køres før og efter en version, med de samme opgaver, så tallene kan sammenlignes. Resultaterne står i [benchmark-resultater.md](benchmark-resultater.md).

## Opgaverne

Hver opgave gives ordret til en ny agent uden forhåndsviden (en subagent uden samtalens kontekst). Den får adgang til projektmappen og skills, men ikke til de eksisterende eksempler som skabelon.

| id | opgave (prompt) | målgruppe | tema |
|---|---|---|---|
| B1 | "Lav en explainer om fotosyntese til børn i 4. klasse. Brug explainer-skillen." | boern | natur |
| B2 | "Lav en explainer om renters rente til voksne, der overvejer at spare op. Brug explainer-skillen." | voksne | økonomi |
| B3 | "Lav en explainer om, hvordan en computerchip virker, til gymnasieelever. Brug explainer-skillen." | unge | elektronik |

B1 og B3 svarer til eksemplerne `fotosyntese` og `chip`, så der findes tal fra før v0.2. B2 er nyt i v0.2 og har intet emne i registret, så den viser, hvordan skillen klarer sig uden færdige figurer.

Agenten må ikke bede om afklaring: målgruppen står i prompten. Den skal levere en bygget fil i `dist/` og stoppe dér (ingen publicering).

## Det, der måles

| mål | hvordan |
|---|---|
| tokens i alt | agentens forbrug fra start til levering (input + output, som rapporteret af værktøjet) |
| værktøjskald | antal kald i alt |
| builds | antal `build`-kørsler |
| tjek og ark | antal `tjek`- og `ark`-kørsler (desktop og mobil hver for sig) |
| råd ved første build | antal råd, den første vellykkede build udskriver |
| råd ved levering | antal råd og `tjek`-problemer i den leverede fil (skal være 0) |
| motor rørt | om agenten ændrede noget i `engine/`, `tools/`, `poses/` eller de indbyggede figurer (skal være nej) |
| nye figurer | figurer, agenten lagde i projektets `figures/` |
| tid | vægur fra start til levering |

## Sådan køres det

1. Lav en tom projektmappe uden for repoet, og installér skills (plugin eller `npm run install-skills`).
2. Start en subagent pr. opgave med prompten ovenfor og arbejdsmappen sat til projektmappen.
3. Når agenten er færdig, så notér tallene fra dens rapport og fra transkriptet. Kør derefter selv `babapapa build <navn>`, `babapapa tjek <navn>` og `babapapa tjek <navn> mobil` og notér råd og problemer.
4. Kør `git status` i motorens mappe for at se, om motoren er rørt.
5. Skriv tallene i [benchmark-resultater.md](benchmark-resultater.md) med dato og version.

## Succes for v0.2

I forhold til tallene fra før v0.2 for samme opgave:

- ingen ændringer i motoren,
- færre builds og tjek-kørsler,
- 0 råd og 0 problemer ved levering,
- mindst 15 % færre tokens.
