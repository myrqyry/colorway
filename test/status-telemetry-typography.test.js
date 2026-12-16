import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const theme = readFileSync(new URL('../themes/Colorway.obt', import.meta.url), 'utf8');
const previewCss = readFileSync(new URL('../src/obs-preview.css', import.meta.url), 'utf8');
const python = process.env.COLORWAY_QT_PYTHON || '/usr/bin/python3';
const available = spawnSync(python, ['-c', 'import PyQt6.QtWidgets'], { encoding: 'utf8' }).status === 0;

test('web status telemetry uses steady-width numeric glyphs without restyling messages', () => {
  for (const target of ['data-stream-status', 'data-record-status', 'data-bitrate']) {
    assert.match(previewCss, new RegExp('\\.obs-sim-statusbar \\[' + target + '\\]'));
  }
  assert.match(previewCss, /\.obs-sim-status-right strong\s*\{/);
  assert.match(previewCss, /font-variant-numeric:\s*tabular-nums/);
  assert.doesNotMatch(previewCss, /\.obs-sim-statusbar\s*\{[^}]*font-family:/s,
    'status messages should retain the interface typeface');
});

test('real Qt uses monospace for OBS telemetry but not regular status messages', { skip: !available }, () => {
  const script = [
    'import json, sys',
    'from PyQt6.QtWidgets import QApplication, QStatusBar, QLabel, QWidget',
    'from PyQt6.QtGui import QFontInfo',
    'from qt_theme import compose_qss',
    'payload=json.load(sys.stdin)',
    'qss,_=compose_qss(payload)',
    'app=QApplication([])',
    'class OBSBasicStatusBar(QStatusBar): pass',
    'bar=OBSBasicStatusBar()',
    'host=QWidget(bar)',
    'labels={}',
    'for name in ["streamTime","recordTime","kbps","cpuUsage","fpsCurrent","droppedFrames","message"]:',
    '  label=QLabel("0123456789",host);label.setObjectName(name);labels[name]=label',
    'bar.addPermanentWidget(host)',
    'app.setStyleSheet(qss)',
    'bar.show();app.processEvents()',
    'fonts={k:QFontInfo(v.font()).family() for k,v in labels.items()}',
    'print(json.dumps(fonts))',
    'assert all("Mono" in fonts[k] for k in labels if k!="message"), fonts',
    'assert "Mono" not in fonts["message"], fonts'
  ].join('\n');
  const result = spawnSync(python, ['-c', 'import sys;sys.path.insert(0,' + JSON.stringify(root + '/scripts') + ')\n' + script], {
    input: JSON.stringify({base: theme, root}),
    encoding: 'utf8', timeout: 15000,
    env: {...process.env, QT_QPA_PLATFORM: 'offscreen'},
  });
  assert.equal(result.status, 0, result.stderr + '\n' + result.stdout);
});
