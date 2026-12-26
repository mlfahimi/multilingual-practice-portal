// Presentation only: no new medical claims, third-party assets or tracking.
export const experience = {
  de: {discover:'Scrollen & entdecken', focus:'Im Mittelpunkt: Sie.', care:'Medizin mit Zeit.', detail:'Persönlich. Verständlich. Gemeinsam.', chapter:'Ihre Gesundheit. Unser Gespräch.'},
  en: {discover:'Scroll to explore', focus:'You, at the centre.', care:'Time for your care.', detail:'Personal. Clear. Together.', chapter:'Your health. Our conversation.'},
  fa: {discover:'با اسکرول کشف کنید', focus:'شما، در مرکز توجه.', care:'فرصتی برای توجه به شما.', detail:'صمیمی. روشن. همراه.', chapter:'سلامت شما؛ گفت‌وگوی ما.'}
};

export function sculpture() {
  return `<div class="urology-mark" aria-hidden="true"><svg viewBox="0 0 400 420" fill="none" focusable="false"><g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M130 50C50 25 25 105 45 177C60 225 120 250 149 211C171 181 153 161 138 153C122 143 119 115 139 99C160 85 158 58 130 50Z"/><path d="M130 50C50 25 25 105 45 177C60 225 120 250 149 211C171 181 153 161 138 153C122 143 119 115 139 99C160 85 158 58 130 50Z" transform="translate(400 0) scale(-1 1)"/><path d="M137 126C193 137 160 225 174 291M263 126C207 137 240 225 226 291M174 291C146 282 142 314 155 333C175 367 225 367 245 333C258 314 254 282 226 291C212 299 188 299 174 291ZM200 358V386"/><path d="M77 83L111 112M64 128L107 130M77 179L114 153M323 83L289 112M336 128L293 130M323 179L286 153" opacity=".45"/></g></svg><img src="/assets/logo.svg" alt="" width="76" height="76" loading="lazy"></div>`;
}

export function atmosphere(){return '';}
export function pageAtmosphere(){return '';}

export function splitWords(text,escape) {
  return text.split('\n').map(line=>line.split(' ').map(word=>`<span>${escape(word)}</span>`).join(' ')).join('<br>');
}
