import subprocess,re,html,urllib.parse,time,sys,json
UA='zz-video-tool/1.0 (offline script)'
def page(u,n=6):
    for k in range(n):
        r=subprocess.run(['curl','-s','-L','-m','30','-D','hd2.txt','-A',UA,'-w','\n%{http_code}',u],capture_output=True).stdout.decode('utf8','replace')
        b,st=r.rsplit('\n',1)
        if st!='429': return st,b
        m=re.findall(r'retry-after: (\d+)',open('hd2.txt').read(),re.I); time.sleep(min(60,int(m[-1]) if m else 10)+1)
    return '429',''
if __name__=='__main__':
    out={}
    for l in open(sys.argv[1]):
        c=l.strip()
        if not c: continue
        st,b=page('https://commons.wikimedia.org/wiki/Category:'+urllib.parse.quote(c.replace(' ','_')))
        th=re.findall(r'<a href="/wiki/(File:[^"]+)"[^>]*class="mw-file-description"[^>]*>\s*<img[^>]*src="([^"]+)"[^>]*data-file-width="(\d+)"[^>]*data-file-height="(\d+)"',b)
        F=[dict(f=urllib.parse.unquote(html.unescape(a)),src=html.unescape(s),w=int(w),h=int(h)) for a,s,w,h in th]
        sub=[html.unescape(x) for x in re.findall(r'title="Category:([^"]+)"',b)]
        out[c]=dict(F=F,sub=sub); json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)
        print('##',c,st,len(F),'| sub:',[s for s in dict.fromkeys(sub)][:14],flush=True); time.sleep(2.5)
