globalThis.fetch=async(url,opts)=>{
 if(!String(url).startsWith('https://generativelanguage.googleapis.com/'))throw Error('Unexpected network request');
 const body=JSON.parse(opts.body),data=JSON.parse(body.contents[0].parts[0].text);
 const review=body.systemInstruction.parts[0].text.startsWith('Review');
 const result=review?{approved:true,supported:true,reason:'test'}:{title:'परीक्षण भक्ति लेख',category:'Granth',paragraphs:Array(3).fill('यह परीक्षण के लिए लिखा गया एक पर्याप्त लंबा हिंदी अनुच्छेद है।'),evidence:data.summary.slice(0,25)};
 return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(result)}]}}]}),{status:200});
};
