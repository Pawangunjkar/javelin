Write the Javelin Deep Answer sections plus structured pitfalls, version notes, follow-ups, optional comparison table (>= 6 rows if `needsComparison` is true), and official references.
- Ordered `sections` keys: `why`, `howItWorks`, `diagramWalkthrough`, `code`, `comparison` (if applicable), `realWorld`, `pitfalls`, `versionNotes`, `followUps`, `memoryHook`, `references`.
- `howItWorks.steps` MUST have step numbers and `stepId`s (`s1`, `s2`, ...) matching the primary diagram's `steps`.
- Only cite official sources in `references`: JLS, JVMS, docs.oracle.com, openjdk.org, docs.spring.io, hibernate.org, postgresql.org.
Return ONLY schema-valid JSON.