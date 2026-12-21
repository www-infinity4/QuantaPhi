// Editorial US listings. Each row is a reviewed seller page, never executable MCP input.
// Match group, store reference, seller, title, USD cents, notes, department, source.
const rows = [
  ["bath","1390391330","Walmart","Mainstays • 6-piece towel set",1597,"Two bath towels, two hand towels and two washcloths in white.","Bathroom","https://www.walmart.com/ip/Mainstays-Performance-Solid-6-Piece-Bath-Towel-Set-White/1390391330"],
  ["tees","mens-spacex-t-shirt-1","SpaceX","SpaceX T-shirt",3500,"One black cotton shirt. Choose a size at the store.","Clothes","https://shop.spacex.com/products/mens-spacex-t-shirt-1"],
  ["tees","14767124393","Walmart","Gildan • 6 crew tees",1898,"About $3.16 per shirt. Price observed for small. Check your size.","Clothes","https://www.walmart.com/ip/Gildan-Men-s-Sft-Style-Crew-Shirt-6-Pack-S/14767124393"],
  ["tees","mens-fh-t-shirt","SpaceX","Falcon Heavy T-shirt",3500,"One cotton graphic tee. Check size availability.","Clothes","https://shop.spacex.com/products/mens-fh-t-shirt"],
  ["shoes","330907599","Walmart","George • Branford dress shoes",3498,"Cap-toe lace-up Oxfords. Choose width and size before ordering.","Shoes","https://www.walmart.com/ip/George-Men-s-Branford-Casual-Dress-Oxfords/330907599"],
  ["mugs","2278290-00-A","Tesla","Thermal Mug",3500,"13.5 oz glazed ceramic with a ridged matte exterior.","Kitchen","https://shop.tesla.com/product/tesla-thermal-mug?sku=2278290-00-A"],
  ["mugs","87607872","Target","Threshold • white stoneware mug",500,"16 oz capacity. Compare size and finish with the Tesla mug.","Kitchen","https://www.target.com/p/16oz-stoneware-stella-mug-white-threshold-8482/-/A-87607872"],
  ["caps","relaxed-t-logo-hat","Tesla","Relaxed T Logo Hat",3000,"Raised T logo. Choose your color at Tesla.","Hats","https://shop.tesla.com/product/relaxed-t-logo-hat"],
  ["caps","5201939588","Walmart","George • cotton twill cap",698,"Solid black baseball cap.","Hats","https://www.walmart.com/ip/George-Men-s-Solid-Cotton-Twill-Baseball-Cap-Black-Soot/5201939588"],
  ["caps","spacex-baseball-cap","SpaceX","SpaceX Cap",3500,"Black Flexfit cap in two size ranges.","Hats","https://shop.spacex.com/products/spacex-baseball-cap"],
  ["caps","fh-baseball-cap","SpaceX","Falcon Heavy Cap",3500,"Choose S/M or L/XL.","Hats","https://shop.spacex.com/products/fh-baseball-cap"],
  ["caps","spacex-x-baseball-cap-l-xl-black","SpaceX","X Cap",3500,"Black stretch-fit cap. Check the selected size.","Hats","https://shop.spacex.com/products/spacex-x-baseball-cap-l-xl-black"],
  ["tees","spacex-corp-collection-unisex-t-shirt","SpaceX","Corp. Collection unisex T-shirt",4500,"Heavyweight cotton, boxy cut, dropped shoulders.","Clothes","https://shop.spacex.com/collections/mens-shirts/products/spacex-corp-collection-unisex-t-shirt"],
  ["sink","S69158007","IKEA","FYNDIG kitchen sink",6400,"Stainless steel, 18⅛ × 15¾ inches. Verify cutout and plumbing.","Kitchen","https://www.ikea.com/us/en/p/fyndig-sink-stainless-steel-s69158007/"],
  ["bed","S59248607","IKEA","NEIDEN twin bed frame",8900,"Pine frame with Luröy slats. Budget separately for a mattress.","Bedroom","https://www.ikea.com/us/en/p/neiden-bed-frame-pine-luroey-s59248607/"]
];
export const picks=rows.map(([group,ref,brand,title,cents,description,category,url])=>({
  id:'pick-'+brand.toLowerCase()+'-'+ref.toLowerCase(),group,brand,title,cents,description,category,url,
  region:'US',observed:'2026-12-20',expires:'2026-12-27T00:00:00Z'
}));
// Manual catalog review each week. Remove unconfirmed amounts from filters and totals.
export function estimate(p,now=Date.now()){
  return Number.isSafeInteger(p.cents)&&p.cents>0&&Date.parse(p.observed)<=now&&now<Date.parse(p.expires)
    ? p.cents : null;
}
export const money=cents=>'$'+(cents/100).toFixed(2);
export const directories=[
 ['Tesla Shop','https://shop.tesla.com/'],
 ['SpaceX catalog','https://shop.spacex.com/collections/all-spacex-products'],
 ['Starlink plans','https://starlink.com/us/service-plans'],
 ['X Premium','https://help.x.com/en/using-x/x-premium'],
 ['Grok','https://x.ai/grok'],
 ['The Boring Company','https://www.boringcompany.com/'],
 ['SpaceX rideshare','https://www.spacex.com/rideshare/'],
 ...['Model 3','Model Y','Model S','Model X','Cybertruck','Roadster','Powerwall','Solar panels','Megapack']
   .map(name=>['Tesla '+name,'https://www.tesla.com/'+name.toLowerCase().replace(' ','')]),
 ['Homes for sale · Zillow','https://www.zillow.com/homes/for_sale/']
];
