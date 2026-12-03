# 30.0 M22：3 張校框卡看得到、待決定；用真答案時舊題號不變、新題接在卷尾；頁表有 2 張頁、框數對定本
import sys, time, json, subprocess
site, port, data, out, base = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4], sys.argv[5]
subprocess.run(['python3', '/home/claude/w30/probe_no2.py', base, str(port), '/tmp/m22_old.json', data], capture_output=True)
subprocess.run(['python3', '/home/claude/w30/probe_no2.py', site, str(port + 1), '/tmp/m22_new.json', data], capture_output=True)
subprocess.run(['python3', '/home/claude/w30/probe30b.py', site, str(port + 2), data, '/tmp/m22_b.json'], capture_output=True)
a = json.load(open('/tmp/m22_old.json')); b = json.load(open('/tmp/m22_new.json')); B = json.load(open('/tmp/m22_b.json'))
want = ['t-gnt-3638-0007#q34-D1', 't-gnt-3638-0007#q34-F022', 't-gnt-3642-0008#q34-F138']
R = {'舊題變號': sum(1 for k in a if a[k] != b.get(k)), '舊題不見': sum(1 for k in a if k not in b), '新題': {k: b.get(k) for k in b if k not in a},
     '三張卡不在待決定': [k for k in want if k not in B['todoAll']], '頁面錯誤': B['errs']}
R['錯'] = R['舊題變號'] + R['舊題不見'] + len(R['三張卡不在待決定']) + len(R['頁面錯誤']) + (0 if sorted(R['新題']) == sorted(want) else 1)
print('合計', json.dumps(R, ensure_ascii=False)); json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1)
