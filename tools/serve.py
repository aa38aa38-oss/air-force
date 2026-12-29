"""本機測試伺服器(不快取)。用法:python tools/serve.py"""
import http.server,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(s): s.send_header('Cache-Control','no-store');super().end_headers()
    def log_message(s,*a): pass
class S(http.server.ThreadingHTTPServer): request_queue_size=128 # 預設 5,手機尺寸重新整理時會漏接
S(('127.0.0.1',8787),H).serve_forever()
