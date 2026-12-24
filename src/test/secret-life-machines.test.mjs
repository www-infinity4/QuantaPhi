import test from 'node:test';import assert from 'node:assert';
import {SECRET_LIFE_CARDS,validCards,byTag,embedUrl} from '../secret-life-machines.mjs';
test('3 cards',()=>assert.equal(SECRET_LIFE_CARDS.length,3));
test('ids valid unique',()=>{assert.ok(validCards());assert.equal(new Set(SECRET_LIFE_CARDS.map(c=>c.videoId)).size,3);});
test('vcr tv radio tags',()=>{assert.equal(byTag('vcr').length,1);assert.equal(byTag('tv').length,1);assert.equal(byTag('radio').length,1);});
test('exact ids',()=>assert.deepEqual(SECRET_LIFE_CARDS.map(c=>c.videoId),['gOULWR4h4Io','dEW8QoJ-5Co','LMxate9gegg']));
test('embed nocookie + bad id throws',()=>{assert.match(embedUrl(SECRET_LIFE_CARDS[0]),/youtube-nocookie.*gOULWR4h4Io/);assert.throws(()=>embedUrl({videoId:'bad'}));});
