// Secret Life of Machines entrance cards — Kris Dec 24. British Channel 4 series
// (1988-1993), Tim Hunkin + Rex Garrod, how VCR/TV/radio work. Kris found it via
// antique radio forums. Data only; render via Quick Card/lite-youtube.
const ID=/^[A-Za-z0-9_-]{11}$/;
export const SECRET_LIFE_CARDS=Object.freeze([
 {id:'secret-life-video-recorder',kind:'youtube',videoId:'gOULWR4h4Io',title:'The Secret Life of the Video Recorder (1991)',tags:['secret-life','vcr','video','entrance','how-it-works']},
 {id:'secret-life-television',kind:'youtube',videoId:'dEW8QoJ-5Co',title:'The Secret Life of the Television — Remastered (1988)',tags:['secret-life','tv','television','entrance','how-it-works']},
 {id:'secret-life-radio',kind:'youtube',videoId:'LMxate9gegg',title:'The Secret Life of the Radio — Remastered',tags:['secret-life','radio','antique-radio','entrance','how-it-works']},
].map(c=>Object.freeze({...c,tags:Object.freeze(c.tags)})));
export function validCards(cards=SECRET_LIFE_CARDS){return cards.every(c=>ID.test(c.videoId)&&c.title&&c.tags.length);}
export function byTag(tag){return SECRET_LIFE_CARDS.filter(c=>c.tags.includes(tag));}
export function embedUrl(c){if(!ID.test(c.videoId))throw new Error('bad video id');return `https://www.youtube-nocookie.com/embed/${c.videoId}?autoplay=1&rel=0`;}
