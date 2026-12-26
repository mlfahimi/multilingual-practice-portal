// Operator-only review document. Never copied into dist/.
export function renderMedicalReview(articles) {
  const changes = {
    bladder: [
      'Pauschale Antibiotikadauern und die Darstellung einer Langzeitgabe als häufig einzig hilfreicher Behandlung durch eine individuelle Nutzen-Risiko-Entscheidung ersetzt.',
      'Unbelegte Prozentangaben zu Chronifizierung und Dialyse sowie Immunstimulanzien-Empfehlungen entfernt.',
      'Starre Trinkmengen, die 15-Minuten-Regel und pauschale Hygiene-/Verhütungsverbote differenziert; Warnzeichen und geeignete Anlaufstellen erläutert.'
    ],
    fungal: [
      'Unzutreffende Darstellung einer beliebigen Pilzwanderung und Umwandlung von Fußpilz in „Speichelpilz“ entfernt.',
      'Den Text auf genitale Beschwerden, vor allem Scheidenpilz, eingegrenzt. Keine Übertragung der Empfehlungen auf beliebige Körperregionen.',
      'Pauschales Auskochen/Desinfizieren sämtlicher Wäsche, unbelegte Ernährungstherapie und unbestimmtes Fortsetzen der Medikamente entfernt; Untersuchung, gezielte Behandlung und schonende Pflege dargestellt.'
    ],
    sti: [
      'Genitale Chlamydien von anderen Erregern abgegrenzt; die pauschale Gleichbehandlung aller Mykoplasmen entfällt.',
      'Schwimmbad-/Saunaübertragung nicht mehr als üblicher Ansteckungsweg dargestellt. Nicht belegte Unfruchtbarkeitsquote und stigmatisierende Aussagen entfernt.',
      'Partnerinformation, passende Tests und ärztlich gesteuerte Behandlung statt pauschaler Partnertherapie erläutert.'
    ],
    bedwetting: [
      'Reguläre Einordnung ab fünf Jahren und individuelle Belastung statt einer starren Behandlungsschwelle ab vier Jahren.',
      'Lob auf beeinflussbares Verhalten bezogen, nicht auf trockene Nächte. Schuldzuweisungen vermieden.',
      'Ungeprüfte Blasenkapazitätsformel und Laserakupunktur-Empfehlung entfernt; etablierte Möglichkeiten und ärztliche Abklärung beschrieben.'
    ],
    stones: [
      'Persönliche Aussagen über vermeintlich bereits vorliegende Blut- und Urinwerte in allgemeine Informationen umgewandelt.',
      'Pauschale Prozentangaben, unbegrenzten Apfelsaft, starre Trink-/Magnesiumdosen und die Abwertung vegetarischer Ernährung entfernt.',
      'Vorbeugung auf Steinart und Befunde bezogen; Kalzium in Lebensmitteln nicht pauschal beschränkt. Warnzeichen für eine mögliche Infektion ergänzt.'
    ]
  };
  const header = [
    '# Ärztliche Freigabe — redaktioneller Entwurf',
    '',
    'Vorbereitet: 24. Oktober 2026 · Website-Version 4',
    '',
    '**Status: nicht ärztlich freigegeben.** Dieser interne Entwurf wurde mit KI-Unterstützung erstellt. Er ist kein Nachweis einer fachärztlichen Prüfung und keine Freigabe zur Veröffentlichung. Der Auftraggeber hat die Vorbereitung einer korrigierten Fassung erlaubt; eine Zustimmung des behandelnden Arztes liegt damit nicht vor.',
    '',
    '## Umfang und Herkunft',
    '',
    'Die fünf Themen und die Frage-Antwort-Struktur wurden beibehalten. Problematische Aussagen wurden korrigiert oder weggelassen; wiederholte Ratschläge wurden zusammengefasst. Es handelt sich deshalb um redaktionell überarbeitete Lesefassungen, nicht um wortgetreue Abschriften oder lediglich entfernte Warnhinweise.',
    '',
    'Die unveränderten 88 Originalabsätze stehen ausschließlich im bearbeitbaren Quellpaket unter `src/archive-content.mjs`. Dateiprüfsumme SHA-256: `872ced38883fc6637de8ccb4faec699493cd95c90b8d1801ea41cf4f2e59ee85`. Diese Datei, ihre historischen Daten und dieses Dokument sind nicht Bestandteil des öffentlichen Website-Ordners `dist`.',
    '',
    'Die Leseransicht enthält „Weiterlesen“/„Read more“/„بیشتر بخوانید“, keine Archivkennzeichnung und keine Datierung auf 2011. Die Langfassungen sind in allen drei Sprachversionen als deutsche Texte gekennzeichnet. Die kurzen Zusammenfassungen sind dreisprachig. Ein allgemeiner Hinweis auf die Grenzen von Website-Informationen bleibt bestehen.',
    '',
    '## Vor der Veröffentlichung',
    '',
    '- [ ] Alle fünf deutschen Langfassungen fachlich prüfen und gewünschte Korrekturen eintragen.',
    '- [ ] Deutsche, englische und persische Kurzfassungen in `src/enhancements.mjs` einschließlich Warnzeichen prüfen.',
    '- [ ] Abgleichen, ob die beschriebenen Untersuchungen und Beratungsleistungen zum tatsächlichen Praxisangebot passen.',
    '- [ ] Allgemeine Hinweise, Quellen, persönliche Daten und rechtliche Texte freigeben.',
    '- [ ] Freigabe mit Name, Datum und geprüfter Version dokumentieren; erst danach die Gesamtvorschau für den öffentlichen Betrieb finalisieren.',
    '',
    'Freigegeben durch: ____________________  Datum: ____________________',
    '',
    'Geprüfte Version / Änderungswünsche: ________________________________________',
    '',
    'Die verlinkten öffentlichen Fachinformationen wurden am 24. Oktober 2026 als redaktionelle Orientierung herangezogen. Sie ersetzen die individuelle Freigabe durch die Praxis nicht.',
    ''
  ].join('\n');
  return header + Object.entries(articles).map(([id,a],i)=>[
    '', '---', '', '## '+(i+1)+'. '+a.title, '', '### Wesentliche Änderungen', '',
    ...changes[id].map(s=>'- '+s), '', '### Vorgesehener Website-Text', '',
    ...a.sections.flatMap(([heading,...paragraphs])=>['#### '+heading,'',...paragraphs.flatMap(p=>[p,''])]),
    '### Quellen', '', ...a.sources.map(([label,url])=>'- ['+label+']('+url+')'), ''
  ].join('\n')).join('\n');
}
