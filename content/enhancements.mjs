// Topics verified against the practice archive (11 March 2011).
// These are new, concise patient summaries, NOT verbatim copies of old treatment advice.
// Medical wording and every translation require approval by the practice before launch.
export const diseaseSources = [
  {id:'bladder', original:'11_Blasenentzundungen.html', url:'https://www.gesundheitsinformation.de/akute-blasenentzuendung.html', label:'IQWiG · Blasenentzündung'},
  {id:'fungal', original:'11_Pilzinfektionen.html', url:'https://gesund.bund.de/scheidenpilz', label:'gesund.bund.de · Scheidenpilz'},
  {id:'sti', original:'11_Ubertragbare_Erkrankungen.html', url:'https://www.liebesleben.de/fuer-alle/sexuell-uebertragbare-infektionen/chlamydien/', label:'LIEBESLEBEN · Chlamydien'},
  {id:'bedwetting', original:'11_Bettnassen.html', url:'https://www.gesundheitsinformation.de/bettnaessen.html', label:'IQWiG · Bettnässen'},
  {id:'stones', original:'11_Nierensteine.html', url:'https://www.gesundheitsinformation.de/nierensteine-und-harnleitersteine.html', label:'IQWiG · Nieren- und Harnleitersteine'}
];
export const enhancements = {
  de: {
    nav:'Erkrankungen', label:'03 / ERKRANKUNGEN', title:'Verstehen hilft.\nDarüber sprechen auch.',
    intro:'Fünf Themen aus unserer Praxis. Erste Orientierung für Ihre Fragen – und Raum für ein persönliches Gespräch.',
    review:'Diese Informationen dienen der allgemeinen Orientierung und ersetzen keine persönliche ärztliche Untersuchung, Diagnose oder Behandlung.',
    source:'Weiterführende Information',
    readMore:'Weiterlesen', articleLanguage:'Weitere Informationen auf Deutsch',
    resourceNotes:["Wie wird eine Blasenentzündung festgestellt und welche Behandlungen kommen infrage? Hier finden Sie die Patienteninformation des IQWiG.", "Das Bundesgesundheitsportal informiert über Scheidenpilz, mögliche Beschwerden und die ärztliche Untersuchung.", "LIEBESLEBEN beantwortet Fragen zu Chlamydien, zu Tests und zum Schutz vor einer Ansteckung.", "Informationen für Familien zu den Ursachen von Bettnässen und zur Unterstützung im Alltag.", "Das IQWiG erklärt, wie Nieren- und Harnleitersteine untersucht und behandelt werden."],
    diseases:[
      ['Blasenentzündungen','Blase & Harnwege','Häufiger Harndrang und Brennen beim Wasserlassen können auf eine Blasenentzündung hinweisen. Meist sind Bakterien die Ursache. Welche Untersuchung und Behandlung sinnvoll ist, hängt von den Beschwerden und persönlichen Risiken ab.','Bei Fieber, Schüttelfrost, Flankenschmerzen, Übelkeit oder Erbrechen bitte rasch ärztliche Hilfe suchen. Wiederkehrende Beschwerden sollten abgeklärt werden.'],
      ['Pilzinfektionen','Beschwerden im Intimbereich','Juckreiz, Brennen oder veränderter Ausfluss können bei einer Pilzinfektion auftreten, haben aber auch andere Ursachen. Häufig sind Hefepilze beteiligt; eine Infektion ist nicht automatisch sexuell übertragen.','Bei erstmaligen, unklaren oder wiederkehrenden Beschwerden ist eine ärztliche Untersuchung sinnvoll. Die passende Behandlung richtet sich nach dem Befund.'],
      ['Übertragbare Erkrankungen','Sexuelle Gesundheit','Sexuell übertragbare Infektionen wie Chlamydien können ohne Beschwerden verlaufen. Brennen oder ungewöhnlicher Ausfluss sind mögliche Anzeichen. Je nach Situation kommen Urinuntersuchungen oder Abstriche infrage.','Ein vertrauliches Gespräch hilft, geeignete Tests und Schutzmöglichkeiten zu besprechen. Bei einem positiven Befund kann auch die Untersuchung oder Behandlung von Sexualpartnern wichtig sein.'],
      ['Bettnässen','Kinderurologie','Wenn Kinder ab fünf Jahren nachts wiederholt einnässen, ist häufig die Blasenkontrolle noch nicht vollständig entwickelt. Das ist weder die Schuld des Kindes noch der Eltern. Druck und Bestrafung helfen nicht.','Bei anhaltender Belastung, erneutem Einnässen oder Beschwerden am Tag ist eine Abklärung sinnvoll. Unterstützung und Behandlung werden individuell besprochen.'],
      ['Nierensteine','Niere & Harnleiter','Harnsteine entstehen aus Ablagerungen im Urin. Kleine Steine bleiben manchmal unbemerkt; andere verursachen starke, wellenartige Schmerzen. Größe und Lage beeinflussen die Behandlung.','Lassen Sie starke Flankenschmerzen umgehend ärztlich abklären. Bei Verdacht auf einen Harnstein mit Fieber, Schüttelfrost oder fehlender Urinausscheidung suchen Sie sofort eine Notaufnahme auf. Vorbeugung wird auf die Steinart und Ihre gesundheitliche Situation abgestimmt.']
    ],
    practiceLabel:'04 / DIE PRAXIS', galleryTitle:'Ein erster Blick.', visitLabel:'05 / IHR BESUCH',
    storyKicker:'IHRE PRAXIS IN MUSTERSTADT', storyNote:'Ein Ort für persönliche Medizin.',
    pause:'Bewegung pausieren', resume:'Bewegung aktivieren',
    skipStory:'Direkt zur Galerie', scrollStory:'Mit dem Scrollen entdecken',
    steps:[['Ankommen.','Ein vertrauter erster Schritt.','Ein heller Empfang, ein persönlicher Kontakt. Lernen Sie die Praxis schon vor Ihrem ersten Besuch kennen.'],['Durchatmen.','Raum für einen ruhigen Moment.','Wer sich mit Gesundheit beschäftigt, bringt oft Fragen mit. Hier dürfen Sie erst einmal ankommen.'],['Vertrauen.','Zeit für das, was Sie bewegt.','Ihre Fragen stehen im Mittelpunkt. Die nächsten Schritte besprechen wir verständlich und gemeinsam.']]
  },
  en: {
    nav:'Conditions', label:'03 / CONDITIONS', title:'Understanding helps.\nSo does talking.',
    intro:'Five topics from our practice. A starting point for your questions – and a personal conversation.',
    review:'This information is for general orientation and does not replace a personal medical assessment, diagnosis or treatment.',
    source:'More information in German',
    readMore:'Read more', articleLanguage:'Further information in German',
    resourceNotes:["How are bladder infections diagnosed and treated? Read the patient guide from IQWiG.", "The German federal health portal explains vaginal yeast infections and what to expect at a medical examination.", "LIEBESLEBEN answers questions about chlamydia, testing and prevention.", "A guide for families on the causes of bedwetting and support for children in daily life.", "IQWiG explains how kidney and ureteral stones are diagnosed and treated."],
    diseases:[
      ['Bladder infections','Bladder & urinary tract','Frequent urges to urinate and burning can indicate a bladder infection, usually caused by bacteria. The appropriate assessment and treatment depend on your symptoms and individual risks.','Seek medical help promptly for fever, chills, flank pain, nausea or vomiting. Repeated episodes also deserve assessment.'],
      ['Fungal infections','Intimate health','Itching, burning or altered discharge may occur with a fungal infection, but other causes are possible. Yeasts are often involved; infection does not necessarily mean sexual transmission.','An examination is useful for first-time, unclear or recurring symptoms. The findings determine which treatment is appropriate.'],
      ['Transmissible infections','Sexual health','Sexually transmitted infections such as chlamydia may cause no symptoms. Burning or unusual discharge are possible signs. Testing may involve a urine sample or a swab.','A confidential discussion helps identify appropriate tests and protection. If an infection is found, sexual partners may also need testing or treatment.'],
      ['Bedwetting','Paediatric urology','Repeated bedwetting from age five often reflects bladder control that is still developing. Neither the child nor the parents are to blame. Pressure and punishment do not help.','Persistent distress, wetting that returns, or daytime symptoms warrant assessment. Support and treatment can be discussed individually.'],
      ['Kidney stones','Kidneys & ureters','Urinary stones form from deposits in urine. Small stones may go unnoticed; others cause severe, wave-like pain. Size and location help determine treatment.','Seek medical assessment without delay for severe flank pain. If a urinary stone is suspected and you have fever, chills or cannot pass any urine, go to an emergency department immediately. Prevention should be tailored to the stone type and your health.']
    ],
    practiceLabel:'04 / THE PRACTICE', galleryTitle:'A closer look.', visitLabel:'05 / YOUR VISIT',
    storyKicker:'YOUR PRACTICE IN MUSTERSTADT', storyNote:'A place for personal care.',
    pause:'Pause motion', resume:'Enable motion',
    skipStory:'Skip to gallery', scrollStory:'Scroll to discover',
    steps:[['Arrive.','A reassuring first step.','A bright reception and a personal welcome. Get to know the practice before your first appointment.'],['Breathe.','Room for a quiet moment.','Health concerns often come with questions. Here, you can take a moment to settle in.'],['Trust.','Time for what matters to you.','Your questions come first. We explain and discuss the next steps together.']]
  },
  fa: {
    nav:'بیماری‌ها', label:'۰۳ / بیماری‌ها', title:'شناخت، کمک می‌کند؛\nگفت‌وگو هم همین‌طور.',
    intro:'پنج موضوع از زمینه‌های فعالیت مطب؛ آشنایی اولیه برای پرسش‌های شما و شروع یک گفت‌وگوی فردی.',
    review:'این اطلاعات برای آشنایی عمومی است و جایگزین معاینه، تشخیص یا درمان فردی توسط پزشک نیست.',
    source:'مطالعه به زبان آلمانی',
    readMore:'بیشتر بخوانید', articleLanguage:'اطلاعات بیشتر به زبان آلمانی',
    resourceNotes:["راهنمای بیماران دربارهٔ تشخیص و درمان عفونت مثانه را در وب‌سایت IQWiG بخوانید.", "پرتال سلامت دولت آلمان دربارهٔ عفونت قارچی واژن، علائم و معاینهٔ پزشکی توضیح می‌دهد.", "وب‌سایت LIEBESLEBEN به پرسش‌های مربوط به کلامیدیا، آزمایش و پیشگیری پاسخ می‌دهد.", "راهنمای خانواده‌ها دربارهٔ علت‌های شب‌ادراری و حمایت از کودک در زندگی روزمره.", "در راهنمای IQWiG با نحوهٔ تشخیص و درمان سنگ‌های کلیه و حالب آشنا می‌شوید."],
    diseases:[
      ['عفونت مثانه','مثانه و مجاری ادراری','تکرر و سوزش ادرار می‌توانند نشانهٔ عفونت مثانه باشند که معمولاً باکتری‌ها عامل آن هستند. بررسی و درمان مناسب به علائم و شرایط فرد بستگی دارد.','در صورت تب، لرز، درد پهلو، تهوع یا استفراغ، سریع کمک پزشکی بگیرید. تکرار این علائم نیز نیازمند بررسی است.'],
      ['عفونت‌های قارچی','سلامت ناحیهٔ تناسلی','خارش، سوزش یا تغییر ترشحات ممکن است ناشی از عفونت قارچی باشند، اما علت‌های دیگری هم دارند. مخمرها از عوامل شایع‌اند و عفونت لزوماً از راه جنسی منتقل نشده است.','اگر علائم برای اولین‌بار بروز کرده، نامشخص است یا تکرار می‌شود، معاینه کمک‌کننده است. درمان بر اساس تشخیص انتخاب می‌شود.'],
      ['عفونت‌های قابل انتقال','سلامت جنسی','عفونت‌های منتقلهٔ جنسی مانند کلامیدیا ممکن است بدون علامت باشند. سوزش یا ترشحات غیرمعمول از نشانه‌های احتمالی‌اند. آزمایش ادرار یا نمونه‌برداری با سواب ممکن است لازم باشد.','در گفت‌وگویی محرمانه، آزمایش و راه‌های محافظت مناسب بررسی می‌شوند. در صورت تشخیص عفونت، بررسی یا درمان شریک جنسی نیز ممکن است اهمیت داشته باشد.'],
      ['شب‌ادراری','اورولوژی کودکان','شب‌ادراری مکرر از پنج‌سالگی اغلب با کامل نشدن کنترل مثانه مرتبط است؛ نه کودک مقصر است و نه والدین. فشار آوردن و تنبیه کمکی نمی‌کند.','اگر مشکل آزاردهنده و مداوم است، پس از مدتی دوباره شروع شده یا با علائم روزانه همراه است، بررسی پزشکی مناسب است. حمایت و درمان متناسب با کودک تعیین می‌شود.'],
      ['سنگ کلیه','کلیه و حالب','سنگ‌های ادراری از رسوب مواد موجود در ادرار تشکیل می‌شوند. سنگ‌های کوچک گاهی بی‌علامت‌اند؛ برخی دیگر درد شدید و موجی ایجاد می‌کنند. اندازه و محل سنگ در انتخاب درمان مؤثرند.','برای درد شدید پهلو بدون تأخیر کمک پزشکی بگیرید. اگر به سنگ ادراری مشکوک هستید و تب، لرز یا قطع ادرار دارید، فوراً به اورژانس مراجعه کنید. پیشگیری متناسب با نوع سنگ و وضعیت سلامت شما تعیین می‌شود.']
    ],
    practiceLabel:'۰۴ / فضای مطب', galleryTitle:'از نزدیک ببینید.', visitLabel:'۰۵ / مراجعهٔ شما',
    storyKicker:'مطب شما در شوِرته', storyNote:'فضایی برای توجه به شما.',
    pause:'توقف حرکت', resume:'فعال کردن حرکت',
    skipStory:'رفتن به گالری', scrollStory:'با اسکرول، بیشتر ببینید',
    steps:[['رسیدن.','اولین قدم، با اطمینان.','پذیرشی روشن و ارتباطی صمیمی. پیش از اولین نوبت، با فضای مطب آشنا شوید.'],['آرام گرفتن.','فرصتی برای یک لحظه آرامش.','نگرانی دربارهٔ سلامت معمولاً با پرسش‌هایی همراه است. اینجا می‌توانید ابتدا کمی آرام بگیرید.'],['اعتماد کردن.','زمانی برای آنچه برایتان مهم است.','پرسش‌های شما در اولویت‌اند. قدم‌های بعدی را روشن توضیح می‌دهیم و با هم درباره‌شان گفت‌وگو می‌کنیم.']]
  }
};
