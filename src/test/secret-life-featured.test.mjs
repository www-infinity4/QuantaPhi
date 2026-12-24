import test from 'node:test'; import assert from 'node:assert/strict';
import {REVIEWED_OWNER_VIDEO_LINKS,REVIEWED_OWNER_VIDEO_CARDS,validateOwnerYouTubeLink} from '../../youtube-owner-video-links.mjs';
const ids=['gOULWR4h4Io','dEW8QoJ-5Co','LMxate9gegg'];
test('secret life featured once each',()=>{for(const id of ids){assert.equal(REVIEWED_OWNER_VIDEO_LINKS.filter(v=>v.videoId===id).length,1,id);assert.equal(REVIEWED_OWNER_VIDEO_CARDS.filter(c=>c.reviewedYouTubeVideoId===id).length,1,id);}});
test('secret life rows valid',()=>{for(const id of ids){const v=REVIEWED_OWNER_VIDEO_LINKS.find(v=>v.videoId===id);assert.equal(validateOwnerYouTubeLink(v),true);assert.match(v.title,/Secret Life of Machines/);}});
test('no duplicate owner videos',()=>{assert.equal(new Set(REVIEWED_OWNER_VIDEO_LINKS.map(v=>v.videoId)).size,REVIEWED_OWNER_VIDEO_LINKS.length);});
