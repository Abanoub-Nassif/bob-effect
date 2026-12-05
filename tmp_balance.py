import sys


def balance(path, line_comments=("//",), block_comments=(("/*", "*/"),), raw_prefix="r"):
    src = open(path, encoding="utf-8").read()
    i, n = 0, len(src)
    depth = {"{": 0, "(": 0, "[": 0}
    pairs = {"}": "{", ")": "(", "]": "["}
    line = 1
    while i < n:
        c = src[i]
        if c == "\n":
            line += 1
            i += 1
            continue
        # raw strings r"..." / r#"..."#
        if c == "r" and i + 1 < n and src[i + 1] in '#"':
            j = i + 1
            hashes = 0
            while j < n and src[j] == "#":
                hashes += 1
                j += 1
            if j < n and src[j] == '"':
                closing = '"' + "#" * hashes
                k = src.find(closing, j + 1)
                if k < 0:
                    print(f"{path}: unterminated raw string at line {line}")
                    return False
                line += src.count("\n", i, k)
                i = k + len(closing)
                continue
        if src.startswith("//", i):
            k = src.find("\n", i)
            i = n if k < 0 else k
            continue
        if src.startswith("/*", i):
            k = src.find("*/", i + 2)
            if k < 0:
                print(f"{path}: unterminated block comment at line {line}")
                return False
            line += src.count("\n", i, k)
            i = k + 2
            continue
        if c == '"':
            j = i + 1
            while j < n:
                if src[j] == "\\":
                    j += 2
                    continue
                if src[j] == '"':
                    break
                if src[j] == "\n":
                    print(f"{path}: newline inside a string at line {line}")
                    return False
                j += 1
            i = j + 1
            continue
        if c == "'":
            # char literal or Rust lifetime; skip a short char literal only
            j = i + 1
            if j < n and src[j] == "\\":
                j += 2
            else:
                j += 1
            if j < n and src[j] == "'":
                i = j + 1
                continue
            i += 1
            continue
        if c in depth:
            depth[c] += 1
        elif c in pairs:
            depth[pairs[c]] -= 1
            if depth[pairs[c]] < 0:
                print(f"{path}: extra {c} at line {line}")
                return False
        i += 1
    ok = all(v == 0 for v in depth.values())
    print(f"{path}: {'balanced' if ok else 'UNBALANCED ' + str(depth)}")
    return ok


allok = True
for p in sys.argv[1:]:
    allok = balance(p) and allok
sys.exit(0 if allok else 1)
