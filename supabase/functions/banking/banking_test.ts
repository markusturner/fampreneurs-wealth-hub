import { assertEquals, assertThrows } from 'https://deno.land/std@0.224.0/assert/mod.ts'
import { handleBanking, simplefinUrl } from '../_shared/banking-api.ts'
Deno.test('SimpleFIN permits only HTTPS Bridge claim URLs',()=>{
 assertEquals(simplefinUrl('https://bridge.simplefin.org/simplefin/claim/one',true).hostname,'bridge.simplefin.org')
 for(const url of ['http://bridge.simplefin.org/simplefin/claim/one','https://127.0.0.1/simplefin/claim/one','https://bridge.simplefin.org.evil.example/simplefin/claim/one','https://bridge.simplefin.org:444/simplefin/claim/one','https://example.com/simplefin/claim/one'])assertThrows(()=>simplefinUrl(url,true))
})
Deno.test('SimpleFIN access credentials required and never accepted in claim URL',()=>{
 assertEquals(simplefinUrl('https://user:password@bridge.simplefin.org/simplefin').pathname,'/simplefin')
 assertThrows(()=>simplefinUrl('https://bridge.simplefin.org/simplefin'))
 assertThrows(()=>simplefinUrl('https://user:password@bridge.simplefin.org/simplefin/claim/one',true))
})
Deno.test('Banking rejects anonymous requests before reading credentials',async()=>{
 const res=await handleBanking(new Request('https://example.invalid',{method:'POST'}),{action:'status'})
 assertEquals(res.status,401)
 assertEquals(await res.json(),{error:'Sign in required.'})
})
Deno.test('Banking preflight has CORS headers',async()=>{
 const res=await handleBanking(new Request('https://example.invalid',{method:'OPTIONS'}),{})
 assertEquals(res.status,200)
 assertEquals(res.headers.get('access-control-allow-origin'),'*')
})
