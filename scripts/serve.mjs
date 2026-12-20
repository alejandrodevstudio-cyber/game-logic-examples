import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,sep,extname} from "node:path";
const root=resolve("."); const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml"};
createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,"http://localhost").pathname);if(path.endsWith("/"))path+="index.html";const file=resolve(root,"."+path);if(!file.startsWith(root+sep)||!types[extname(file)]){res.writeHead(404).end();return;}const bytes=await readFile(file);res.writeHead(200,{"Content-Type":types[extname(file)]});res.end(bytes);}catch{res.writeHead(404).end();}}).listen(8765,"127.0.0.1");
