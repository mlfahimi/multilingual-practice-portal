// Editorial draft, 24 October 2026. Medical approval has NOT been granted.
// Original source paragraphs remain unchanged in archive-content.mjs (not published).
// These German readers are shared across locales; summaries are localized separately.
export const medicalReview = { status: 'awaiting-physician-approval', prepared: '2026-10-24' };
export const medicalArticles = {
  bladder: {
    title: 'Blasenentzündungen',
    sections: [
      ['Wie entsteht eine Blasenentzündung?',
        'Meist gelangen Bakterien über die Harnröhre in die Blase. Häufig stammen sie aus der eigenen Darmflora. Frauen sind wegen ihrer kürzeren Harnröhre öfter betroffen. Typisch sind häufiges Wasserlassen, starker Harndrang und Brennen. Beschwerden allein sagen jedoch nicht sicher, welcher Erreger oder welche andere Ursache dahintersteckt.'],
      ['Wann ist eine Untersuchung wichtig?',
        'Treten bei Beschwerden der Harnwege Fieber, Schüttelfrost, Flankenschmerzen, Übelkeit oder Erbrechen auf, suchen Sie rasch ärztliche Hilfe. Eine Nierenbeckenentzündung kann dahinterstecken. Auch bei Schwangerschaft, bei Kindern und Männern sowie bei anhaltenden oder wiederkehrenden Beschwerden ist ärztlicher Rat wichtig.',
        'Je nach Situation helfen eine Urinuntersuchung und gegebenenfalls weitere Untersuchungen. Ein selbst durchgeführter Urintest kann eine ärztliche Beurteilung nicht ersetzen. Hausärztliche, urologische oder gynäkologische Praxen können geeignete Anlaufstellen sein.'],
      ['Wie wird behandelt?',
        'Ob Antibiotika erforderlich sind, hängt vom Verlauf und den persönlichen Risiken ab. Bei manchen unkomplizierten Infektionen kommt nach ärztlicher Abwägung auch eine Behandlung der Beschwerden infrage. Wirkstoff und Dauer einer Antibiotikatherapie werden individuell festgelegt. Medikamente bitte wie vereinbart anwenden, nicht eigenständig verlängern, wechseln oder absetzen.'],
      ['Was hilft bei wiederkehrenden Beschwerden?',
        'Wiederholte Infektionen sind ein Anlass, mögliche Auslöser und die bisherige Behandlung zu besprechen. Eine vorbeugende Antibiotikatherapie kommt nur für ausgewählte Situationen infrage; Nutzen, Nebenwirkungen und Resistenzrisiken müssen abgewogen werden. Nach den Wechseljahren kann im Einzelfall auch eine örtliche Östrogenbehandlung besprochen werden.'],
      ['Was kann ich im Alltag beachten?',
        'Eine ausreichende, zur eigenen Gesundheit passende Trinkmenge und eine schonende Intimpflege sind sinnvoll. Bei Herz- oder Nierenerkrankungen sollte die Trinkmenge abgestimmt werden. Intimsprays und übermäßiges Waschen sind nicht nötig.',
        'Geschlechtsverkehr kann Infektionen begünstigen. Wasserlassen danach wird häufig empfohlen, ist aber kein sicherer Schutz; eine feste Minutenfrist ist nicht erforderlich. Spermienabtötende Verhütungsmittel und Diaphragmen können das Risiko erhöhen. Bei wiederkehrenden Beschwerden lassen sich Alternativen besprechen. Für viele verbreitete Hausmittel und Vorbeugungstipps fehlen verlässliche Wirksamkeitsnachweise.']
    ],
    sources: [
      ['IQWiG · Akute Blasenentzündung', 'https://www.gesundheitsinformation.de/akute-blasenentzuendung.html'],
      ['IQWiG · Blasenentzündungen vorbeugen', 'https://www.gesundheitsinformation.de/blasenentzuendungen-vorbeugen.html'],
      ['BIÖG · Blasenentzündungen', 'https://www.frauengesundheitsportal.de/themen/sexuelle-gesundheit/blasenentzuendungen-zystitis/']
    ]
  },
  fungal: {
    title: 'Pilzinfektionen',
    sections: [
      ['Was steckt hinter Beschwerden im Intimbereich?',
        'Bei Pilzinfektionen im Genitalbereich sind häufig Hefepilze beteiligt. Sie können auch ohne Beschwerden vorkommen. Vermehren sie sich unter günstigen Bedingungen, kann eine Entzündung entstehen. Eine Pilzinfektion bedeutet deshalb weder automatisch mangelnde Hygiene noch eine sexuell übertragene Erkrankung.',
        'Juckreiz, Brennen, Rötung oder veränderter Ausfluss können auch andere Ursachen haben. Die folgenden Hinweise betreffen vor allem Scheidenpilz; Beschwerden an anderen Körperstellen müssen gesondert beurteilt werden.'],
      ['Wann sollte ich ärztlichen Rat suchen?',
        'Wenn die Ursache unklar ist, die Beschwerden erstmals auftreten, stark sind oder wiederkehren, ist eine Untersuchung sinnvoll. Das gilt besonders bei Schwangerschaft oder geschwächter Immunabwehr. Gegebenenfalls wird ein Abstrich untersucht. Auch Medikamente wie Antibiotika und Erkrankungen wie Diabetes können bei der Abklärung eine Rolle spielen.'],
      ['Wie wird behandelt?',
        'Bei bestätigtem Scheidenpilz kommen Antipilzmittel infrage, etwa örtlich angewendete Cremes oder Vaginalpräparate. Welches Mittel und welche Behandlungsdauer geeignet sind, hängt vom Befund ab. Halten Sie sich an die ärztliche Empfehlung beziehungsweise die Gebrauchsinformation. Bei ausbleibender Besserung ist eine erneute Abklärung wichtig.',
        'Eine beschwerdefreie Partnerperson wird nicht automatisch mitbehandelt. Bestehen auch dort Beschwerden, sollte die Ursache untersucht werden.'],
      ['Was ist bei der Pflege zu beachten?',
        'Verzichten Sie auf Scheidenspülungen und Intimsprays. Joghurt, Knoblauch oder ätherische Öle gehören nicht als selbst gewählte Behandlung in die Scheide: Nutzen und Sicherheit sind nicht ausreichend belegt, Reizungen sind möglich. Eine schonende Pflege ersetzt keine gezielte Behandlung, wenn diese erforderlich ist.']
    ],
    sources: [
      ['gesund.bund.de · Scheidenpilz', 'https://gesund.bund.de/scheidenpilz'],
      ['IQWiG · Behandlung von Scheidenpilz', 'https://www.gesundheitsinformation.de/was-hilft-gegen-eine-pilzinfektion-der-vagina-scheidenpilz.html']
    ]
  },
  sti: {
    title: 'Übertragbare Erkrankungen',
    sections: [
      ['Warum kann eine Infektion unbemerkt bleiben?',
        'Sexuell übertragbare Infektionen können ohne deutliche Beschwerden verlaufen. Bei genitalen Chlamydien sind beispielsweise Brennen beim Wasserlassen, ungewöhnlicher Ausfluss oder Schmerzen möglich. Auch ohne Symptome kann eine Infektion weitergegeben werden. Bei einem Verdacht oder einem positiven Befund einer Partnerperson ist eine Beratung sinnvoll.'],
      ['Wie werden Chlamydien übertragen?',
        'Genitale Chlamydien werden vor allem bei vaginalem, analem oder oralem Sexualkontakt übertragen, außerdem durch gemeinsam benutztes Sexspielzeug. Schwimmbadwasser oder ein gewöhnlicher Saunabesuch sind keine typischen Übertragungswege dieser Infektion.',
        'Kondome können das Risiko deutlich verringern, bieten jedoch keinen vollständigen Schutz. Für andere sexuell übertragbare Erreger können sich Übertragungswege, Tests und Behandlung unterscheiden.'],
      ['Wie erfolgt die Untersuchung?',
        'In einem vertraulichen Gespräch werden Beschwerden und mögliche Kontakte besprochen. Abhängig von der Situation werden Urin oder Abstriche untersucht. Ein Test sollte zur vermuteten Infektion und zur betroffenen Körperstelle passen. Nicht jedes Brennen oder jeder Ausfluss ist durch Chlamydien verursacht.'],
      ['Was passiert nach einem positiven Befund?',
        'Chlamydien werden mit geeigneten Antibiotika behandelt. Nehmen Sie diese für die verordnete Dauer ein, auch wenn Beschwerden vorher verschwinden. Unbehandelte Infektionen können unter anderem die Fortpflanzungsorgane schädigen; frühzeitige Behandlung hilft, solche Folgen zu vermeiden.',
        'Informieren Sie die Personen, mit denen Sie in den letzten sechs Monaten Sex hatten, damit sie sich untersuchen und bei Bedarf behandeln lassen können. Ein Befund ist kein Anlass für Schuldzuweisungen.',
        'Verzichten Sie während der Behandlung auf Sex. Nach einer Einmaldosis gilt das auch für die sieben folgenden Tage. Warten Sie außerdem, bis die Beschwerden abgeklungen sind und Ihre Partnerin oder Ihr Partner eine erforderliche Behandlung ebenfalls abgeschlossen hat. Besprechen Sie ärztlich, wann Sexualkontakt wieder möglich ist und wann Sie sich erneut testen lassen sollten.']
    ],
    sources: [
      ['IQWiG · Chlamydien-Infektion', 'https://www.gesundheitsinformation.de/chlamydien-infektion.html'],
      ['LIEBESLEBEN · Chlamydien', 'https://www.liebesleben.de/fuer-alle/sexuell-uebertragbare-infektionen/chlamydien/'],
      ['CDC · Hinweise nach einer Chlamydienbehandlung (Englisch)', 'https://www.cdc.gov/std/treatment-guidelines/chlamydia.htm']
    ]
  },
  bedwetting: {
    title: 'Bettnässen',
    sections: [
      ['Warum nässen manche Kinder nachts ein?',
        'Die nächtliche Blasenkontrolle entwickelt sich nicht bei allen Kindern gleich schnell. Von Bettnässen spricht man üblicherweise bei wiederholtem Einnässen im Schlaf ab einem Alter von fünf Jahren. Weder das Kind noch die Eltern sind daran schuld. Viele Kinder werden mit der Zeit von selbst trocken.'],
      ['Wann ist eine Abklärung sinnvoll?',
        'Ab fünf Jahren kann eine ärztliche Abklärung helfen, die Situation einzuordnen. Besonders wichtig ist sie, wenn zusätzlich Beschwerden am Tag auftreten, das Einnässen nach einer längeren trockenen Phase zurückkehrt oder das Kind und die Familie stark belastet sind.',
        'Im Gespräch geht es unter anderem um Trink- und Toilettengewohnheiten, die bisherige Entwicklung und begleitende Beschwerden. Je nach Befund kommen eine körperliche Untersuchung und ein Urintest hinzu. Ein gemeinsam geführtes Protokoll kann hilfreich sein.'],
      ['Wie können Eltern unterstützen?',
        'Bleiben Sie ruhig und vermeiden Sie Vorwürfe oder Bestrafung. Regelmäßiges Trinken über den Tag und ein Toilettengang vor dem Schlafengehen können Teil eines vereinbarten Alltagsplans sein. Ein durstiges Kind darf grundsätzlich auch abends trinken. Bei einer Behandlung mit Desmopressin gelten besondere Trinkregeln. Halten Sie sich genau an die ärztlich festgelegten Mengen und Zeiten, da zu viel Flüssigkeit gefährlich sein kann.',
        'Lob kann sich auf Schritte beziehen, die das Kind selbst beeinflussen kann, etwa das Mitführen eines Protokolls. Eine trockene Nacht lässt sich dagegen nicht willentlich erzwingen.'],
      ['Welche Behandlungsmöglichkeiten gibt es?',
        'Ob eine Behandlung begonnen wird, hängt insbesondere von der Belastung und der Bereitschaft des Kindes ab. Elektronische Wecksysteme wie Klingelhosen können helfen, benötigen aber Geduld und Unterstützung. In ausgewählten Situationen kommen ärztlich verordnete Medikamente infrage. Die Anwendung und die dazugehörigen Trinkregeln müssen genau besprochen werden.']
    ],
    sources: [
      ['IQWiG · Bettnässen', 'https://www.gesundheitsinformation.de/bettnaessen.html'],
      ['IQWiG · Bettnässen behandeln', 'https://www.gesundheitsinformation.de/wie-laesst-sich-bettnaessen-behandeln.html']
    ]
  },
  stones: {
    title: 'Nierensteine',
    sections: [
      ['Wie entstehen Harnsteine?',
        'Nierensteine entstehen, wenn sich Stoffe aus dem Urin ablagern und Kristalle bilden. Häufig enthalten sie Kalzium, es gibt aber verschiedene Steinarten. Wandert ein Stein in den Harnleiter, kann er den Urinabfluss behindern. Manche Steine bleiben unbemerkt, andere verursachen heftige, wellenförmige Schmerzen.'],
      ['Wann brauche ich rasch Hilfe?',
        'Lassen Sie starke, wellenartige Flankenschmerzen umgehend ärztlich abklären. Bei Verdacht auf einen Harnstein mit Fieber, Schüttelfrost oder ausbleibender Urinausscheidung suchen Sie sofort eine Notaufnahme auf. Warten Sie nicht auf einen regulären Praxistermin. Versuchen Sie nicht, die Beschwerden durch besonders große Trinkmengen selbst zu behandeln.'],
      ['Wie wird die passende Behandlung gewählt?',
        'Größe, Lage und Art des Steins sowie Beschwerden und Begleiterkrankungen bestimmen das Vorgehen. Kleine Steine können von selbst abgehen. In anderen Fällen werden Medikamente oder ein Eingriff benötigt. Ob Abwarten, eine Stoßwellenbehandlung oder eine endoskopische Entfernung geeignet ist, wird anhand der Untersuchung entschieden.',
        'Zur Vorbeugung weiterer Steine sind die Zusammensetzung eines verfügbaren Steins sowie gegebenenfalls Blut- und Urinwerte hilfreich. Eine allgemeine Website kann persönliche Untersuchungsergebnisse nicht vorwegnehmen.'],
      ['Was kann erneuten Steinen vorbeugen?',
        'Regelmäßiges Trinken über den Tag verteilt kann den Urin verdünnen. Die geeignete Menge sollte zu Ihrer Gesundheit passen; insbesondere bei Herz- oder Nierenerkrankungen ist eine individuelle Absprache wichtig. Wasser ist ein geeignetes Getränk. Zuckerreiche Getränke sollten nicht unbegrenzt getrunken werden.',
        'Ernährungsempfehlungen richten sich nach der Steinart und den Befunden. Häufig stehen eine ausgewogene Kost, weniger Salz und ein maßvoller Verzehr tierischer Eiweiße im Vordergrund. Kalziumhaltige Lebensmittel sollten bei Kalziumoxalatsteinen nicht pauschal gestrichen werden. Ob eine Anpassung oxalatreicher Lebensmittel sinnvoll ist, lässt sich individuell besprechen.',
        'Nahrungsergänzungsmittel oder Medikamente zur Vorbeugung sind nicht für alle Betroffenen nötig. Nehmen Sie beispielsweise Magnesium oder Kalzium nicht allein aufgrund einer allgemeinen Empfehlung gegen Nierensteine ein.']
    ],
    sources: [
      ['IQWiG · Nieren- und Harnleitersteine', 'https://www.gesundheitsinformation.de/nierensteine-und-harnleitersteine.html'],
      ['IQWiG · Vorbeugung von Nierensteinen', 'https://www.gesundheitsinformation.de/vorbeugung-von-nierensteinen.html'],
      ['Öffentliches Gesundheitsportal Österreich · Nierensteine', 'https://www.gesundheit.gv.at/krankheiten/nieren-harnblase/nierensteine.html'],
      ['Europäische Gesellschaft für Urologie · Leitlinie zu Harnsteinen (Englisch)', 'https://uroweb.org/guidelines/urolithiasis/chapter/guidelines']
    ]
  }
};
