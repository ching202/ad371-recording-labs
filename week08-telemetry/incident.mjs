const seconds=Number(process.argv[2]||65),end=Date.now()+seconds*1000;let total=0,errors=0;
while(Date.now()<end){const r=await fetch('http://localhost:8080/api/error');total++;if(r.status===500)errors++;await r.text();await new Promise(r=>setTimeout(r,100));}console.log(JSON.stringify({total,errors}));
