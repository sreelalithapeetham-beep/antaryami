(function(){
if(location.hostname==="antaryami-1.onrender.com"){
const originalFetch=window.fetch;
window.fetch=function(url,options){
if(typeof url==="string"&&url.startsWith("/api")){
url="https://antaryami-2026.onrender.com"+url;
}
return originalFetch(url,options);
};
}
})();