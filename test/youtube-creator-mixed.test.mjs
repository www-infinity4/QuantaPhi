import {REVIEWED_OWNER_VIDEO_LINKS, REVIEWED_OWNER_VIDEO_CARDS, validateOwnerYouTubeLink} from '../youtube-owner-video-links.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CREATOR_CHANNELS, parseCreatorInput, mixCreatorVideos, pageCreatorVideos, CREATOR_MIX_SOURCE, LANDING_AUTISM_SOURCE, AGORA_SOU_MAE_SOURCE} from '../youtube-creator-mixed-core.mjs';
import {parseCreatorUploads, creatorUploadsApi} from '../workers/quantaphi-site/creator-uploads.mjs';
import {findSourceCard, isPublicSourceCard, validSourceCard} from '../source-quick-cards.mjs';
import {ALL_FEED_CARDS} from '../quanta-feed.mjs';
import {departmentFor} from '../quanta-context-placement.mjs';

const video=(channelId,videoId,title)=>({channelId,videoId,title,sourceUrl:'https://www.youtube.com/watch?v='+videoId,publishedAt:null});

test('Creator mix preserves known channel IDs and a separate owner-linked Samirah source',()=>{
 assert.deepEqual(CREATOR_CHANNELS.map(c=>c.key),['gana','abbe','julie','samirah','brittikitty','landing','agorasoumae','autism-out-loud','dekret']);
 assert.equal(CREATOR_CHANNELS[0].channelId,'UC6ySmwN_K8fGGD2EKLQdEGA');
 assert.equal(CREATOR_CHANNELS[1].channelId,'UCFsg41h5GN7TAxFUK3Sl00w');
 assert.equal(CREATOR_CHANNELS[2].channelId,'UCt_P3xPrrnOkYT5UQQ4vUIg');
 assert.equal(CREATOR_CHANNELS[0].seed[0].videoId,'OqRb8RKNgQQ');
 assert.equal(CREATOR_CHANNELS[2].seed[0].videoId,'G6zpr59jEas');
 assert.ok(CREATOR_CHANNELS.every(c=>c.url.startsWith('https://www.youtube.com/@')||c.url.startsWith('https://www.youtube.com/channel/UC')));
});

test('owner additions accept only genuine YouTube video and channel links',()=>{
 assert.deepEqual(parseCreatorInput('https://youtu.be/OqRb8RKNgQQ?is=abc'),{type:'video',videoId:'OqRb8RKNgQQ'});
 assert.deepEqual(parseCreatorInput('https://www.youtube.com/watch?v=G6zpr59jEas'),{type:'video',videoId:'G6zpr59jEas'});
 assert.deepEqual(parseCreatorInput('https://www.youtube.com/shorts/G6zpr59jEas'),{type:'video',videoId:'G6zpr59jEas'});
 assert.deepEqual(parseCreatorInput('https://www.youtube.com/channel/UC6ySmwN_K8fGGD2EKLQdEGA'),{type:'channel',channelId:'UC6ySmwN_K8fGGD2EKLQdEGA'});
 assert.deepEqual(parseCreatorInput('https://www.youtube.com/@ganatribe'),{type:'handle',handle:'ganatribe'});
 for(const bad of ['javascript:alert(1)','https://youtube.com.evil.test/watch?v=OqRb8RKNgQQ','https://youtu.be.evil.test/OqRb8RKNgQQ','https://www.youtube.com/watch?v=bad','https://www.youtube.com:444/watch?v=OqRb8RKNgQQ','https://user:pass@www.youtube.com/watch?v=OqRb8RKNgQQ']){
  assert.equal(parseCreatorInput(bad),null,bad);
 }
});

test('mixed carousel removes duplicate IDs, preserves per-channel turns and paginates without fake results',()=>{
 const rows=[
  video('gana','OqRb8RKNgQQ','Mama'),
  video('gana','Hgnky3ALB4Y','Garden'),
  video('abbe','cF6XusNOfjM','Daycare'),
  video('julie','G6zpr59jEas','Trees'),
  video('gana','OqRb8RKNgQQ','Duplicate')
 ];
 const mixed=mixCreatorVideos(rows,['gana','abbe','julie']);
 assert.deepEqual(mixed.map(x=>x.videoId),['OqRb8RKNgQQ','cF6XusNOfjM','G6zpr59jEas','Hgnky3ALB4Y']);
 assert.deepEqual(pageCreatorVideos(mixed,0,2).map(x=>x.videoId),['OqRb8RKNgQQ','cF6XusNOfjM']);
 assert.deepEqual(pageCreatorVideos(mixed,2,2).map(x=>x.videoId),['G6zpr59jEas','Hgnky3ALB4Y']);
 assert.deepEqual(pageCreatorVideos(mixed,100,8),[]);
});

const xml=`<?xml version="1.0"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015">
 <yt:channelId>UC6ySmwN_K8fGGD2EKLQdEGA</yt:channelId>
 <entry><yt:videoId>Hgnky3ALB4Y</yt:videoId><title>The Garden &amp; Mama</title>
 <published>2026-11-11T13:00:25+00:00</published></entry>
 <entry><yt:videoId>Hgnky3ALB4Y</yt:videoId><title>Duplicate</title></entry>
 <entry><yt:videoId>invalid</yt:videoId><title>Wrong ID</title></entry></feed>`;

test('bounded official RSS parser validates source channel, ID, title, date and deduplicates',()=>{
 const found=parseCreatorUploads(xml,'UC6ySmwN_K8fGGD2EKLQdEGA');
 assert.equal(found.length,1);
 assert.equal(found[0].videoId,'Hgnky3ALB4Y');
 assert.equal(found[0].title,'The Garden & Mama');
 assert.equal(found[0].sourceUrl,'https://www.youtube.com/watch?v=Hgnky3ALB4Y');
 assert.equal(found[0].publishedAt,'2026-11-11T13:00:25+00:00');
 assert.deepEqual(parseCreatorUploads(xml,'UCt_P3xPrrnOkYT5UQQ4vUIg'),[]);
});

test('read-only edge handler has fixed YouTube RSS origin, bounded results and rejects invalid channels',async()=>{
 let requested;
 const fetcher=async url=>{requested=String(url);return new Response(xml,{status:200});};
 const bad=await creatorUploadsApi(new Request('https://quantaphi.org/api/creator-uploads?channel=not-a-channel'),fetcher);
 assert.equal(bad.status,400);
 assert.equal(requested,undefined);
 const ok=await creatorUploadsApi(new Request('https://quantaphi.org/api/creator-uploads?channel=UC6ySmwN_K8fGGD2EKLQdEGA'),fetcher);
 assert.equal(ok.status,200);
 const json=await ok.json();
 assert.equal(json.complete,false);
 assert.equal(json.videos.length,1);
 assert.equal(json.source,'YouTube public uploads RSS');
 assert.equal(new URL(requested).hostname,'www.youtube.com');
 assert.equal(new URL(requested).pathname,'/feeds/videos.xml');
 assert.equal(new URL(requested).searchParams.get('channel_id'),'UC6ySmwN_K8fGGD2EKLQdEGA');
});

test('mixed channel Quick Card is a Public/Media Oracle card with one click-to-play official player',()=>{
 const card=findSourceCard('youtube-creator-mix');
 assert.equal(card?.id,CREATOR_MIX_SOURCE.id);
 assert.ok(isPublicSourceCard(card));
 assert.ok(validSourceCard(card));
 assert.equal(departmentFor(card),'media');
 assert.ok(ALL_FEED_CARDS.some(c=>c.id===card.id));
 const ui=readFileSync(new URL('../youtube-creator-mixed-card.mjs',import.meta.url),'utf8');
 const experience=readFileSync(new URL('../quanta-card-experience.mjs',import.meta.url),'utf8');
 const worker=readFileSync(new URL('../workers/quantaphi-site/worker.js',import.meta.url),'utf8');
 assert.match(ui,/Load more videos/);
 assert.match(ui,/Add channel or video/);
 assert.match(ui,/youtube-nocookie\.com\/embed/);
 assert.match(ui,/Stop playback/);
 assert.match(ui,/localStorage/);
 assert.match(experience,/mountMixedCreatorCard\(root,card\)/);
 assert.match(worker,/if\(incoming\.pathname==='\/api\/creator-uploads'\)return videoAPI\(request,env,fetch,ctx\)/);
 const api=readFileSync(new URL('../workers/quantaphi-site/video-api.mjs',import.meta.url),'utf8');
 assert.match(api,/if\(path==='\/api\/creator-uploads'\)return creatorUploadsApi\(request,fetcher,ctx\)/);
 assert.doesNotMatch(ui,/autoplay=1/);
});

test('Samirah owner-linked seed appears in creator mix without claiming a verified RSS channel ID',()=>{
 const channel=CREATOR_CHANNELS.find(row=>row.key==='samirah');
 assert.ok(channel);
 assert.equal(channel.channelId,null);
 assert.equal(channel.seed.length,1);
 assert.equal(channel.seed[0].videoId,'UPFgnpkm7MQ');
 assert.equal(channel.seed[0].sourceUrl,'https://www.youtube.com/watch?v=UPFgnpkm7MQ');
 assert.ok(CREATOR_MIX_SOURCE.name.includes('Samirah'));
 const all=CREATOR_CHANNELS.flatMap(row=>row.seed.map(v=>({...v,channelId:row.key})));
 assert.equal(mixCreatorVideos(all,CREATOR_CHANNELS.map(row=>row.key)).filter(v=>v.videoId==='UPFgnpkm7MQ').length,1);
});


test('LANDing Autism publisher has a standalone Public/Media full-channel Quick Card with six original video links',()=>{
 const channel=CREATOR_CHANNELS.find(row=>row.key==='landing');
 assert.ok(channel);
 assert.equal(channel.name,'LANDing Autism');
 assert.equal(channel.channelId,'UCQU1zvNELO2AatGXMRQ2bSw');
 assert.equal(channel.url,'https://www.youtube.com/@LANDingAutism');
 assert.equal(channel.seed.length,6);
 assert.deepEqual(channel.seed.map(v=>v.videoId),[
  'QR_c5m1RLtk','ZXcfl1rNQP0','MuZXaYXfPXs','xDr8qOYR93M','rS_P180JLU8','4CjRqGBkjQY'
 ]);
 assert.ok(channel.seed.every(v=>v.sourceUrl==='https://www.youtube.com/watch?v='+v.videoId));
 const card=findSourceCard('landing-autism-youtube');
 assert.equal(card?.id,LANDING_AUTISM_SOURCE.id);
 assert.equal(card?.initialCreatorChannel,'landing');
 assert.equal(card?.youtubeMixedFeed,true);
 assert.ok(isPublicSourceCard(card));
 assert.ok(validSourceCard(card));
 assert.equal(departmentFor(card),'media');
 assert.ok(ALL_FEED_CARDS.some(c=>c.id===card.id));
 const ui=readFileSync(new URL('../youtube-creator-mixed-card.mjs',import.meta.url),'utf8');
 assert.ok(ui.includes('card.initialCreatorChannel'));
 assert.match(ui,/Full channel/);
 assert.match(ui,/Load more videos/);
 assert.ok(ui.includes('youtube-nocookie.com/embed'));
});

test('Becki owner video opens its verified Autism Out Loud channel as a Public/Media Quick Card',()=>{
 const channel=CREATOR_CHANNELS.find(c=>c.key==='autism-out-loud');
 assert.ok(channel,'The requested publisher must be indexed');
 assert.equal(channel.name,'Becki | Autism Out Loud Coach');
 assert.equal(channel.channelId,'UC4ZlERGU2sUoBP_ssCagn5g');
 assert.equal(channel.url,'https://www.youtube.com/@autismoutloudcoach');
 assert.equal(channel.videosUrl,'https://www.youtube.com/@autismoutloudcoach/shorts');
 assert.equal(channel.seed.length,16,'The requested video plus all 15 observed public uploads remain browsable without live RSS');
 assert.equal(new Set(channel.seed.map(v=>v.videoId)).size,16);
 for(const upload of parseCreatorUploads(beckiFeed(),channel.channelId)){
  assert.ok(channel.seed.some(v=>v.videoId===upload.videoId&&v.title===upload.title),'Reviewed fallback must retain official title/ID '+upload.videoId);
 }
 assert.equal(channel.seed[0].videoId,'L9x-4pLKG50');
 assert.equal(channel.seed[0].title,'When My Autistic Daughter Has No Wet Wipes! 😂❤️');
 assert.ok(channel.seed.every(v=>v.channelId===channel.channelId&&v.sourceUrl==='https://www.youtube.com/watch?v='+v.videoId));
 const card=findSourceCard('autism-out-loud-youtube');
 assert.equal(card?.initialCreatorChannel,channel.key);
 assert.equal(card?.featureUrl,channel.videosUrl);
 assert.equal(card?.official,channel.url);
 assert.equal(card?.youtubeMixedFeed,true);
 assert.ok(isPublicSourceCard(card));
 assert.ok(validSourceCard(card));
 assert.equal(departmentFor(card),'media');
 assert.equal(ALL_FEED_CARDS.filter(c=>c.id===card.id).length,1);
});

// Original public Atom response captured 2026-11-22. YouTube's root
// yt:channelId omits UC, while its author and feed links use the full UC ID.
const beckiFeed=()=>readFileSync(new URL('./fixtures/autism-out-loud-uploads.xml',import.meta.url),'utf8');
test('actual YouTube upload feed remains readable when its channel field omits UC',async()=>{
 const channelId='UC4ZlERGU2sUoBP_ssCagn5g',xml=beckiFeed();
 const rows=parseCreatorUploads(xml,channelId);
 assert.equal(rows.length,15);
 assert.equal(rows[0].videoId,'iWXbl9-5O98');
 assert.equal(rows[0].publishedAt,'2026-11-21T20:27:15+00:00');
 assert.ok(rows.every(v=>v.channelId===channelId));
 const response=await creatorUploadsApi(new Request('https://quantaphi.org/api/creator-uploads?channel='+channelId),async()=>new Response(xml));
 assert.equal(response.status,200);
 const body=await response.json();
 assert.equal(body.complete,false);
 assert.equal(body.videos.length,15);
});

test('an unrelated RSS channel is rejected even when a link contains the requested full channel ID',async()=>{
 const expected='UC4ZlERGU2sUoBP_ssCagn5g';
 const mismatched=beckiFeed().replaceAll('<yt:channelId>4ZlERGU2sUoBP_ssCagn5g</yt:channelId>','<yt:channelId>6ySmwN_K8fGGD2EKLQdEGA</yt:channelId>');
 assert.deepEqual(parseCreatorUploads(mismatched,expected),[]);
 const response=await creatorUploadsApi(new Request('https://quantaphi.org/api/creator-uploads?channel='+expected),async()=>new Response(mismatched));
 assert.equal(response.status,502);
 assert.equal((await response.json()).ok,false);
});

test('AGORA SOU MÃE verified publisher has one dedicated full-channel Public/Media Quick Card',()=>{
 const channel=CREATOR_CHANNELS.find(c=>c.key==='agorasoumae');
 assert.ok(channel,'Verified YouTube publisher appears in the creator selector');
 assert.equal(channel.name,'AGORA SOU MÃE');
 assert.equal(channel.channelId,'UCjht-pbc_924v1ovsKHZd9Q');
 assert.equal(channel.url,'https://www.youtube.com/@agorasoumae173');
 assert.equal(channel.seed.length,7,'Use only seven source-identified video IDs, not an invented full archive');
 assert.deepEqual(channel.seed.map(v=>v.videoId),[
  'XNXSduqwZ54','VnDurY3dysA','5vkwoZXc6Vg','GzTixQ8PVvY','ZqXrplTyGg0','MNcG0UM9t4c','97l1heMfoiE'
 ]);
 assert.ok(channel.seed.every(v=>v.sourceUrl==='https://www.youtube.com/watch?v='+v.videoId));
 assert.equal(channel.seed[0].videoId,'XNXSduqwZ54');
 assert.equal(channel.seed[0].sourceUrl,'https://www.youtube.com/watch?v=XNXSduqwZ54');
 assert.equal(channel.seed[0].title,'MAMÃES ASSISTAM ESTE VIDEO');
 const card=findSourceCard('agora-sou-mae-youtube');
 assert.equal(card?.id,AGORA_SOU_MAE_SOURCE.id);
 assert.equal(card?.initialCreatorChannel,'agorasoumae');
 assert.equal(card?.youtubeMixedFeed,true);
 assert.equal(card?.official,'https://www.youtube.com/@agorasoumae173');
 assert.equal(card?.featureUrl,'https://www.youtube.com/@agorasoumae173/videos');
 assert.ok(isPublicSourceCard(card)&&validSourceCard(card));
 assert.equal(departmentFor(card),'media');
 assert.ok(ALL_FEED_CARDS.some(c=>c.id===card.id));
 const ui=readFileSync(new URL('../youtube-creator-mixed-card.mjs',import.meta.url),'utf8');
 assert.match(ui,/card.initialCreatorChannel/);
 assert.ok(ui.includes('/api/creator-uploads?channel='));
 assert.match(ui,/Load more videos/);
 assert.ok(ui.includes('youtube-nocookie.com/embed/'));
});

test('XNXSduqwZ54 has a single original-video media card without unsupported archive or rights claims',()=>{
 const id='XNXSduqwZ54';
 const rows=REVIEWED_OWNER_VIDEO_LINKS.filter(v=>v.videoId===id);
 assert.equal(rows.length,1);
 const v=rows[0];
 assert.equal(v.title,'MAMÃES ASSISTAM ESTE VIDEO');
 assert.equal(v.sourceUrl,'https://www.youtube.com/watch?v='+id);
 assert.equal(v.observedAt,'2026-11-22');
 assert.equal(v.publisherVerified,false,'Existing owner video schema does not grant publication rights');
 assert.equal(v.publishedAt,null);
 assert.equal(v.contentBoundary,'general-media');
 assert.ok(validateOwnerYouTubeLink(v));
 const c=REVIEWED_OWNER_VIDEO_CARDS.find(row=>row.reviewedYouTubeVideoId===id);
 assert.ok(c&&isPublicSourceCard(c)&&validSourceCard(c));
 assert.equal(c.image,'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg');
 assert.equal(departmentFor(c),'media');
 assert.ok(ALL_FEED_CARDS.some(row=>row.id===c.id));
});

test('GANA outages use a labeled snapshot without substituting another channel',async()=>{
 const get=channel=>creatorUploadsApi(new Request('https://quantaphi.org/api/creator-uploads?channel='+channel),async()=>new Response('',{status:503}));
 const channel='UC6ySmwN_K8fGGD2EKLQdEGA';
 const data=await (await get(channel)).json();
 assert.equal(data.stale,true);
 assert.equal(data.source,'YouTube public uploads RSS');
 assert.equal(data.delivery,'saved');
 assert.equal(data.videos.length,15);
 assert.ok(data.videos.every(v=>v.channelId===channel&&v.origin==='snapshot'));
 assert.equal((await get('UC6ySMwN_K8fGGD2EKLQdEGA')).status,502);
});

test('ДЕКРЕТ channel has all 18 observed uploads and a source-linked standalone Public/Media Quick Card',()=>{
 const channel=CREATOR_CHANNELS.find(c=>c.key==='dekret');
 assert.ok(channel,'Verified ДЕКРЕТ publisher must be in the existing creator catalog');
 assert.equal(channel.name,'ДЕКРЕТ');
 assert.equal(channel.channelId,'UC_z0l4Wm8yai_rDlZ2iPjrg');
 assert.equal(channel.url,'https://www.youtube.com/channel/UC_z0l4Wm8yai_rDlZ2iPjrg');
 assert.equal(channel.seed.length,18,'Do not silently substitute RSS-only coverage for all 18 listed uploads');
 assert.deepEqual(channel.seed.map(v=>v.videoId),[
  'BNMCCyjAb74','FC7SEj-F0vo','Nb9HuzcsEvQ','YlNcU6CRrAs','sOaDnUxD_aQ','1tWQ9VFfMW8',
  'Hs5ikoqJaz8','7tlG8T_BxbI','N3iYfTLJotk','ylJz_HPP7l8','qVidBmlJrZw','cGFBILXi0QY',
  'eCvKvwvQmn4','2kjUNfI4wj4','7y06kzGb3zo','MRKCrFVFAjQ','7NSg9XlBdho','tgwwm_iR698'
 ]);
 assert.equal(new Set(channel.seed.map(v=>v.videoId)).size,18,'No duplicate uploads');
 assert.equal(channel.seed[0].title,'Кормить грудью легко');
 assert.ok(channel.seed.every(v=>v.channelId===channel.channelId&&v.publishedAt===null));
 assert.ok(channel.seed.every(v=>v.sourceUrl==='https://www.youtube.com/watch?v='+v.videoId));
 const card=findSourceCard('dekret-youtube');
 assert.ok(card,'Dedicated Public source card exists');
 assert.equal(card.initialCreatorChannel,'dekret');
 assert.equal(card.initialCreatorVideoId,'BNMCCyjAb74');
 assert.equal(card.featureUrl,'https://www.youtube.com/channel/UC_z0l4Wm8yai_rDlZ2iPjrg/videos');
 assert.equal(card.youtubeMixedFeed,true);
 assert.ok(isPublicSourceCard(card)&&validSourceCard(card));
 assert.equal(departmentFor(card),'media');
 assert.equal(ALL_FEED_CARDS.filter(c=>c.id===card.id).length,1);
 const ui=readFileSync(new URL('../youtube-creator-mixed-card.mjs',import.meta.url),'utf8');
 assert.match(ui,/Load more videos/);
 assert.match(ui,/card.initialCreatorVideoId/);
 assert.match(ui,/youtube-nocookie\.com\/embed/);
});
