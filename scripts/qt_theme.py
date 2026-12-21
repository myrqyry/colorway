"""Shared offscreen adapter for Colorway QSS (not the OBS parser)."""
import math
import re


def compose_qss(payload):
    variables = {'--obsFontScale': str(payload.get('obsFontScale', 10)), '--obsPadding': str(payload.get('obsPadding', 4))}
    css = []
    for source in [payload['base'], *payload.get('ancestors', []), payload.get('variant', '')]:
        source = re.sub(r'/\*.*?\*/', '', source, flags=re.S)
        block = re.search(r'@OBSThemeVars\s*\{(.*?)\}', source, re.S)
        if block:
            variables.update(dict(re.findall(r'(--\w+):\s*([^;]+);', block[1])))
        css.append(re.sub(r'@OBSTheme(?:Meta|Vars)\s*\{.*?\}', '', source, flags=re.S))

    # Match OBSApp_Themes.cpp: quoted function values become raw QSS strings.
    # Preserve any other string tokens and the authored QSS unchanged.
    for name, value in list(variables.items()):
        if value.startswith(("'url(", "'rgba(", '"url(', '"rgba(')) and value[-1] == value[0]:
            variables[name] = value[1:-1]

    def evaluate(value, trail=()):
        value = value.strip()
        alias = re.fullmatch(r'var\((--\w+)\)', value)
        if alias:
            key = alias[1]
            if key in trail:
                raise ValueError(f'Cyclic OBS theme alias: {" -> ".join((*trail, key))}')
            return evaluate(variables[key], trail + (key,))
        expression = re.fullmatch(r'(calc|min|max)\s*\((.*)\)', value, flags=re.S)
        if not expression:
            return value

        # OBS uses a binary operator/separator per call, not CSS calc precedence.
        # Complex expressions are written with nested calls.
        kind, args = expression.groups()
        depth = 0
        separators = []
        for i, char in enumerate(args):
            depth += (char == '(') - (char == ')')
            if depth < 0:
                break
            if depth == 0 and char in '+-*/,':
                separators.append(i)
        allowed = '+-*/' if kind == 'calc' else ','
        if depth or len(separators) != 1 or args[separators[0]] not in allowed:
            raise ValueError(f'Invalid OBS theme math: {value} (use two operands and nested calls)')
        pos = separators[0]
        left = evaluate(args[:pos], trail)
        right = evaluate(args[pos + 1:], trail)
        number = r'(-?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+))(\w*)'
        a, b = re.fullmatch(number, left), re.fullmatch(number, right)
        if not a or not b or (a[2] and b[2] and a[2] != b[2]):
            raise ValueError(f'Invalid OBS theme math operands: {value}')
        x, y = float(a[1]), float(b[1])
        if kind == 'min':
            result = min(x, y)
        elif kind == 'max':
            result = max(x, y)
        elif args[pos] == '+':
            result = x + y
        elif args[pos] == '-':
            result = x - y
        elif args[pos] == '*':
            result = x * y
        elif y:
            result = x / y
        else:
            raise ValueError(f'Division by zero in OBS theme math: {value}')
        if not all(map(math.isfinite, (x, y, result))):
            raise ValueError(f'Non-finite OBS theme math: {value}')
        return f'{result:g}{a[2] or b[2]}'

    def token(key):
        return evaluate(variables[key], (key,))

    qss = re.sub(r'var\((--\w+)\)', lambda m: token(m[1]), '\n'.join(css))
    assert 'var(' not in qss
    return qss, token
