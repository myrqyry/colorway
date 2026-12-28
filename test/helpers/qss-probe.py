"""Offscreen Qt checks against composed repository QSS; no OBS config changes.

Input is JSON {base: theme text, variant: optional text, root: asset search root}.
Math evaluation is a test adapter for OBS's documented two-operand grammar;
Qt itself is the oracle for selectors, cascade, geometry, and rendered icons.
"""
import json
import os
import re
import sys

os.environ.setdefault('QT_QPA_PLATFORM', 'offscreen')
from PyQt6.QtCore import QDir, QPoint, Qt, QSize, QRect
from PyQt6.QtGui import QColor, QPalette, QPainter, QIcon, QImage
from PyQt6.QtTest import QTest
from PyQt6.QtWidgets import (QApplication, QWidget, QDialog, QVBoxLayout, QPushButton, QToolButton,
                            QHBoxLayout, QSizePolicy, QSlider,
                            QComboBox, QLineEdit, QSpinBox, QDoubleSpinBox, QCheckBox, QRadioButton, QListWidget, QScrollBar, QScrollArea, QStackedWidget, QFrame, QGroupBox, QLabel, QStyle,
                            QStyleOptionSlider, QStyleOptionGroupBox, QStyleOptionSpinBox, QAbstractButton,
                            QStyleOptionButton, QTabBar, QStyleOptionTab, QToolBar, QTableView, QCalendarWidget)

payload = json.load(sys.stdin)
checks = set(payload.get('checks', ['icons', 'focus', 'scroll', 'group', 'picker']))
# Share the exact same adapter with the standalone preview reference.
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts'))
from qt_theme import compose_qss
qss, token = compose_qss(payload)
app = QApplication([])
QDir.addSearchPath('theme', payload['root'])
app.setStyle('Fusion')
app.setStyleSheet(qss)


class SourceSelectButton(QAbstractButton):
    # Match OBS's exposed widget type and CE_PushButton state painting contract.
    def paintEvent(self, event):
        opt = QStyleOptionButton()
        opt.initFrom(self)
        if self.isChecked(): opt.state |= QStyle.StateFlag.State_On
        if self.isDown(): opt.state |= QStyle.StateFlag.State_Sunken
        self.style().drawControl(QStyle.ControlElement.CE_PushButton, opt, QPainter(self), self)


window = QWidget()
layout = QVBoxLayout(window)
button = QPushButton()
button.setProperty('class', ['icon-plus'])
button.setCheckable(True)
button.setFocusPolicy(Qt.FocusPolicy.NoFocus)
button.setFixedSize(100, 44)
layout.addWidget(button)
tool = QToolButton()
tool.setProperty('class', ['icon-plus'])
tool.setCheckable(True)
tool.setFocusPolicy(Qt.FocusPolicy.NoFocus)
tool.setFixedSize(44, 44)
layout.addWidget(tool)
combo = QComboBox()
combo.addItems(['One', 'Two'])
layout.addWidget(combo)
picker = SourceSelectButton()
picker.setCheckable(True)
picker.setFixedSize(180, 70)
picker_layout = QVBoxLayout(picker)
picker_name = QLabel('Source name')
picker_name.setObjectName('name')
picker_layout.addWidget(picker_name)
layout.addWidget(picker)
group = QGroupBox('Group title')
group.setFixedSize(180, 90)
layout.addWidget(group)
scroll = QScrollBar(Qt.Orientation.Vertical)
scroll.setRange(0, 100)
scroll.setPageStep(20)
scroll.setValue(30)
scroll.setFixedSize(10, 160)
layout.addWidget(scroll)
window.show()
app.processEvents()


def center_color(widget):
    image = widget.grab().toImage()
    return image.pixelColor(image.width() // 2, image.height() // 2).name()


def icon_color(role):
    path = token('--cw_icon_plus_' + role).removeprefix('url(theme:').removesuffix(')')
    with open(os.path.join(payload['root'], path)) as svg:
        return re.search(r'(?:fill|stroke)="(#[\da-f]{6})"', svg.read(), re.I)[1].lower()


# The '+' crosses its exact center; compare authored SVG ink with a real Qt grab.
button.setChecked(False)
button.setDown(False)
app.processEvents()
if 'icons' in checks:
    assert center_color(button) == icon_color('base'), ('normal icon', center_color(button), icon_color('base'))
button.setDown(True)
app.processEvents()
if 'icons' in checks:
    assert center_color(button) == icon_color('primary'), ('pressed icon', center_color(button), icon_color('primary'))
button.setDown(False)
button.setChecked(True)
app.processEvents()
if 'icons' in checks:
    assert center_color(button) == icon_color('primary'), ('checked icon', center_color(button), icon_color('primary'))
QTest.mouseMove(button, QPoint(button.width() // 2, button.height() // 2))
app.processEvents()
if 'icons' in checks:
    assert center_color(button) == icon_color('primary_hover'), ('checked hover icon', center_color(button), icon_color('primary_hover'))
QTest.mouseMove(window, QPoint(window.width() - 1, window.height() - 1))
tool.setChecked(True)
app.processEvents()
if 'icons' in checks:
    assert center_color(tool) == icon_color('base'), ('checked tool icon', center_color(tool), icon_color('base'))

combo.setFocus()
app.processEvents()
assert combo.hasFocus()
image = combo.grab().toImage()
border = image.pixelColor(1, image.height() // 2).name()
if 'focus' in checks:
    assert border == QColor(token('--cw_input_focus_border')).name(), ('combo focus border', border, token('--cw_input_focus_border'))

opt = QStyleOptionSlider()
scroll.initStyleOption(opt)
page = scroll.style().subControlRect(QStyle.ComplexControl.CC_ScrollBar, opt,
                                    QStyle.SubControl.SC_ScrollBarAddPage, scroll)
assert not page.isEmpty()
image = scroll.grab().toImage()
page_color = image.pixelColor(page.center()).name()
if 'scroll' in checks:
    assert page_color == QColor(token('--bg_base')).name(), ('scroll page', page_color, token('--bg_base'))

opt_group = QStyleOptionGroupBox()
group.initStyleOption(opt_group)
frame = group.style().subControlRect(QStyle.ComplexControl.CC_GroupBox, opt_group,
                                    QStyle.SubControl.SC_GroupBoxFrame, group)
if 'group' in checks:
    assert frame.top() >= 10, ('group title reservation', frame.top())

if 'quiet-separators' in checks:
    from PyQt6.QtWidgets import QMainWindow,QDockWidget,QSplitter
    neutral=QColor(token('--bg_base')).name()
    line=QColor(token('--border_base')).name()
    accent=QColor(token('--primary')).name()
    for orientation in [Qt.Orientation.Horizontal,Qt.Orientation.Vertical]:
        horizontal=orientation==Qt.Orientation.Horizontal
        main=QMainWindow()
        main.setMouseTracking(True)
        main.resize(600,400)
        main.move(410,180)
        main.setCentralWidget(QLabel('Preview'))
        dock=QDockWidget('Scenes')
        dock.setWidget(QLabel('Main camera'))
        main.addDockWidget(Qt.DockWidgetArea.LeftDockWidgetArea if horizontal else Qt.DockWidgetArea.TopDockWidgetArea,dock)
        main.show()
        main.raise_()
        main.activateWindow()
        app.processEvents()
        a,b=dock.geometry(),main.centralWidget().geometry()
        points=[QPoint(x,b.center().y()) for x in range(a.right()+1,b.left())] if horizontal else [QPoint(b.center().x(),y) for y in range(a.bottom()+1,b.top())]
        assert len(points)==3, ('dock separator resize width changed',len(points))
        QTest.mouseMove(main,b.center())
        QTest.qWait(40)
        im=main.grab().toImage()
        colors=[im.pixelColor(p).name() for p in points]
        assert colors==[neutral,line,neutral], ('dock separator idle weight',orientation,colors)
        QTest.mouseMove(main,points[1])
        QTest.qWait(40)
        im=main.grab().toImage()
        assert all(im.pixelColor(p).name()==accent for p in points), ('dock separator hover lost',orientation,[im.pixelColor(p).name() for p in points],main.cursor().shape())
        main.close()
        splitter=QSplitter(orientation)
        splitter.setHandleWidth(5)
        splitter.addWidget(QLabel('Left'))
        splitter.addWidget(QLabel('Right'))
        splitter.resize(320,140)
        splitter.move(410,180)
        splitter.show()
        splitter.raise_()
        splitter.activateWindow()
        app.processEvents()
        handle=splitter.handle(1)
        def sample():
            im=handle.grab().toImage()
            return [im.pixelColor(x,im.height()//2).name() for x in range(im.width())] if horizontal else [im.pixelColor(im.width()//2,y).name() for y in range(im.height())]
        QTest.mouseMove(splitter,QPoint(1,1))
        app.processEvents()
        colors=sample()
        assert len(colors)==5 and colors[0]==colors[-1]==neutral and colors[2]==line, ('splitter idle weight',orientation,colors)
        QTest.mouseMove(handle,handle.rect().center())
        QTest.qWait(40)
        assert all(c==accent for c in sample()), ('splitter hover lost',orientation,sample())
        splitter.close()

if 'dock-action-room' in checks:
    from PyQt6.QtWidgets import QMainWindow,QDockWidget
    main=QMainWindow()
    main.resize(540,320)
    main.setCentralWidget(QLabel('Preview'))
    dock=QDockWidget('Sources')
    dock.setMinimumWidth(200)
    dock.setWidget(QLabel('Source list'))
    main.addDockWidget(Qt.DockWidgetArea.LeftDockWidgetArea,dock)
    main.show()
    app.processEvents()
    actions=[dock.findChild(QAbstractButton,name) for name in ['qt_dockwidget_floatbutton','qt_dockwidget_closebutton']]
    title=QRect(0,0,dock.width(),dock.widget().geometry().top())
    for button in actions:
        assert button and button.isVisible()
        rect=button.geometry()
        assert rect.height()>=button.iconSize().height(), ('dock icon vertically squeezed',button.objectName(),rect.getRect(),button.iconSize())
        assert rect.width()>=button.iconSize().width(), ('dock icon horizontally squeezed',button.objectName(),rect.getRect())
        assert title.contains(rect), ('dock action outside title',rect.getRect(),title.getRect())
        assert abs(rect.center().y()-title.center().y())<=2, ('dock action alignment',rect.getRect(),title.getRect())
    assert not actions[0].geometry().intersects(actions[1].geometry()), 'dock actions overlap'
    main.close()

if 'dock-title-render-authority' in checks:
    from PyQt6.QtWidgets import QMainWindow, QDockWidget
    main = QMainWindow()
    main.setCentralWidget(QLabel('Preview'))
    dock = QDockWidget('Scenes', main)
    contents = QListWidget()
    contents.addItem('Scene')
    dock.setWidget(contents)
    dock.setMinimumWidth(240)
    main.addDockWidget(Qt.DockWidgetArea.LeftDockWidgetArea, dock)
    main.resize(650, 400)
    main.show()
    app.processEvents()
    def title_pixels():
        image = dock.grab().toImage()
        return tuple(image.pixel(x,y) for x in range(5,80) for y in range(contents.geometry().top()))
    baseline = title_pixels()
    assert dock.font().weight() == 400
    assert dock.palette().windowText().color().name() == QColor(token('--text')).name()
    assert contents.visualItemRect(contents.item(0)).height() == 32
    app.setStyleSheet(qss + '\nQDockWidget::title { color: #ff0000; font-weight: 100; }')
    app.processEvents()
    assert title_pixels() == baseline, 'title subcontrol color/weight must not be mistaken for rendered title ink'
    app.setStyleSheet(qss + '\nQMainWindow QDockWidget { color: #00ff00; font-weight: 900; }')
    app.processEvents()
    assert title_pixels() != baseline, 'widget palette and font drive the native title'
    main.close()
    app.setStyleSheet(qss)
    app.processEvents()

if 'dock-title-proportion' in checks:
    from PyQt6.QtWidgets import QMainWindow, QDockWidget, QStyleOptionDockWidget
    from PyQt6.QtGui import QFontMetrics
    main = QMainWindow()
    main.setCentralWidget(QLabel("Preview"))
    dock = QDockWidget("Sources", main)
    dock.setWidget(QLabel("Native contents"))
    dock.setMinimumWidth(240)
    main.addDockWidget(Qt.DockWidgetArea.LeftDockWidgetArea, dock)
    main.resize(650,400)
    main.show()
    app.processEvents()
    # QSS sets the subcontrol font, not necessarily the widget font.
    # Compare actual rendered title pixels with the same title omitted.
    rect = QRect(0,0,dock.width(),dock.widget().geometry().top())
    before = dock.grab().toImage()
    dock.setWindowTitle("")
    app.processEvents()
    blank = dock.grab().toImage()
    ys = [y for y in range(rect.height()) if any(before.pixel(x,y)!=blank.pixel(x,y) for x in range(0,100))]
    assert ys, "visible title ink"
    ink = max(ys)-min(ys)+1
    print(f"dock title height={rect.height()}, ink={ink}",file=sys.stderr)
    assert ink >= 10, ("larger dock title ink",ink)
    assert rect.height()<=32 and ink/rect.height()>=.47, ("compact title proportion",ink,rect.height())
    main.close()

if 'settings-section-spacing' in checks:
    from PyQt6.QtWidgets import QFormLayout
    class OBSBasicSettings(QDialog):
        pass
    host=OBSBasicSettings()
    layout=QVBoxLayout(host)
    section=QGroupBox('General')
    form=QFormLayout(section)
    label=QLabel('Name')
    field=QLineEdit('Example filename')
    form.addRow(label,field)
    form.addRow('Mode',QComboBox())
    layout.addWidget(section)
    host.resize(460,180)
    host.show()
    app.processEvents()
    opt=QStyleOptionGroupBox()
    section.initStyleOption(opt)
    style=section.style()
    cc=QStyle.ComplexControl.CC_GroupBox
    frame=style.subControlRect(cc,opt,QStyle.SubControl.SC_GroupBoxFrame,section)
    title=style.subControlRect(cc,opt,QStyle.SubControl.SC_GroupBoxLabel,section)
    gap=frame.top()-title.bottom()-1
    assert 1<=gap<=5, ('settings legend gap',gap,title.getRect(),frame.getRect())
    assert abs(title.left()-label.geometry().left())<=3, ('settings legend alignment',title.getRect(),label.geometry().getRect())
    assert label.geometry().top()>frame.top(), 'settings label clears frame'
    assert field.height()>=field.minimumHeight(), 'settings field clipped'
    host.close()

if 'floating-section-title' in checks:
    class OBSPropertiesView(QScrollArea):
        pass
    area = OBSPropertiesView()
    area.setWidgetResizable(True)
    panel = QWidget()
    form = QVBoxLayout(panel)
    section = QGroupBox("Camera Controls")
    section_form = QVBoxLayout(section)
    nested = QGroupBox("Exposure")
    nested_form = QVBoxLayout(nested)
    field = QSpinBox()
    nested_form.addWidget(field)
    section_form.addWidget(nested)
    form.addWidget(section)
    area.setWidget(panel)
    area.resize(500, 300)
    area.show()
    app.processEvents()
    for box in (section, nested):
        option = QStyleOptionGroupBox()
        box.initStyleOption(option)
        style = box.style()
        cc = QStyle.ComplexControl.CC_GroupBox
        outline = style.subControlRect(cc, option, QStyle.SubControl.SC_GroupBoxFrame, box)
        title = style.subControlRect(cc, option, QStyle.SubControl.SC_GroupBoxLabel, box)
        assert abs(title.center().y() - outline.top()) <= 2, ("title on outline", title.getRect(), outline.getRect())
        assert title.top() >= 0 and title.right() < box.width(), ("title contained", title.getRect())
        img = box.grab().toImage()
        assert img.pixelColor(box.width()//2, outline.top()).name() == QColor(token('--border_base')).name(), "outline visible"
        assert img.pixelColor(title.left()+1, outline.top()).name() != QColor(token('--border_base')).name(), "outline interrupted by title"
    assert field.mapTo(nested, QPoint()).y() > title.bottom(), "field clears title"
    assert frame.top() >= 10, "unrelated group reservation unchanged"

if 'picker' in checks:
    assert picker_name.palette().color(QPalette.ColorRole.WindowText).name() == QColor(token('--text')).name(), 'normal source label'
picker.setChecked(True)
app.processEvents()
if 'picker' in checks:
    assert picker_name.palette().color(QPalette.ColorRole.WindowText).name() == QColor(token('--text')).name(), 'checked source label'

# OBS Settings pages use a QScrollArea with an auto-filled contents widget.
# A transparent stylesheet background can paint as black instead of showing the
# parent QDialog's palette. Check the real nested Qt widget arrangement.
if any(x in checks for x in ('settings', 'combo-size', 'form-size')):
    class OBSBasicSettings(QDialog):
        pass

    settings = OBSBasicSettings()
    settings.resize(700, 550)
    pages_layout = QVBoxLayout(settings)
    pages = QStackedWidget(settings)
    pages_layout.addWidget(pages)
    appearance = QWidget()
    appearance.setObjectName('appearancePage')
    pages.addWidget(appearance)
    appearance_layout = QVBoxLayout(appearance)
    area = QScrollArea(appearance)
    area.setFrameShape(QFrame.Shape.NoFrame)
    area.setWidgetResizable(True)
    appearance_layout.addWidget(area)
    contents = QWidget()
    contents.setObjectName('appearancePageContents')
    contents_layout = QVBoxLayout(contents)
    contents_layout.addWidget(QLabel('Appearance'))
    group_panel = QGroupBox('Controls', contents)
    group_layout = QVBoxLayout(group_panel)
    enabled_checkbox = QCheckBox('Enabled option')
    disabled_checkbox = QCheckBox('Disabled option')
    disabled_checkbox.setEnabled(False)
    disabled_label = QLabel('Disabled text')
    disabled_label.setEnabled(False)
    group_layout.addWidget(enabled_checkbox)
    group_layout.addWidget(disabled_checkbox)
    group_layout.addWidget(disabled_label)
    settings_combo = QComboBox(group_panel)
    settings_combo.addItems(['NV12 (8-bit, 4:2:0, 2 planes)', 'I444'])
    group_layout.addWidget(settings_combo)
    spin = QSpinBox(group_panel)
    double_spin = QDoubleSpinBox(group_panel)
    line = QLineEdit('Filename formatting', group_panel)
    group_layout.addWidget(spin)
    group_layout.addWidget(double_spin)
    group_layout.addWidget(line)
    contents_layout.addWidget(group_panel)
    contents_layout.addStretch()
    area.setWidget(contents)
    settings.show()
    app.processEvents()
    if 'form-size' in checks:
        # Compact OBS native form layouts compress these fields to 16 pixels
        # unless the minimumHeight is applied to the actual control class.
        for field in (spin, double_spin, line):
            minimum = field.minimumHeight()
            required = max(24, field.fontMetrics().height() + 8)
            assert minimum >= required, ('settings form minimum height', field.metaObject().className(), minimum, required)
    if 'combo-size' in checks:
        # Native OBS Compact density had QComboBox sizeHint=26 but minHeight=8;
        # its form layout subsequently squeezed the widget to 16 pixels.
        # Assert the real minimum, not only the nominal size hint.
        required = max(24, settings_combo.fontMetrics().height() + 8)
        minimum = settings_combo.minimumHeight()
        assert minimum >= required, ('settings combo minimum height', minimum, required)
    image = contents.grab().toImage()
    background = QColor(token('--bg_window')).name()
    pixels = {image.pixelColor(x, image.height() - 40).name()
              for x in range(8, image.width() - 8)}
    assert background in pixels, ('settings background', sorted(pixels), background)
    assert pixels == {background}, ('settings default must be texture-free', sorted(pixels), background)
    # In the historical failure this label's ink equalled the group fill.
    # Assert Qt's styled, disabled palette on the actual child, not only QSS text.
    expected_disabled = QColor(token('--on_panel_disabled')).name()
    observed_disabled = disabled_checkbox.palette().color(
        QPalette.ColorGroup.Disabled, QPalette.ColorRole.WindowText).name()
    assert observed_disabled == expected_disabled, (
        'settings disabled checkbox ink', observed_disabled, expected_disabled)
    label_disabled = disabled_label.palette().color(
        QPalette.ColorGroup.Disabled, QPalette.ColorRole.WindowText).name()
    assert label_disabled == expected_disabled, (
        'settings disabled label ink', label_disabled, expected_disabled)
    # The unchecked indicator must expose its visible outline in the raster.
    ink = QColor(token('--on_panel_outline')).name()
    checkbox_image = enabled_checkbox.grab().toImage()
    indicator_inks = {checkbox_image.pixelColor(x, y).name()
                      for y in range(min(24, checkbox_image.height()))
                      for x in range(min(24, checkbox_image.width()))}
    assert ink in indicator_inks, ('unchecked checkbox outline', ink, sorted(indicator_inks))

if 'sidebar-focus' in checks:
    # The Settings nav was patterned before fadaf55; removing the SVG made
    # a pre-existing generic QListWidget:focus accent frame glaringly visible.
    class OBSBasicSettings(QDialog):
        pass
    dialog = OBSBasicSettings()
    dialog.resize(320, 420)
    layout = QVBoxLayout(dialog)
    nav = QListWidget(dialog)
    nav.addItems(['General', 'Appearance', 'Stream', 'Output'])
    nav.setCurrentRow(1)
    layout.addWidget(nav)
    alternate = QLineEdit('Other control', dialog)
    layout.addWidget(alternate)
    dialog.show()
    alternate.setFocus()
    app.processEvents()
    inactive = nav.grab().toImage().pixelColor(1, nav.height() // 2).name()
    nav.setFocus()
    app.processEvents()
    active = nav.grab().toImage().pixelColor(1, nav.height() // 2).name()
    expected = QColor(token('--bg_dock')).name()
    assert inactive == expected, ('settings sidebar idle edge', inactive, expected)
    # Qt may repaint the patterned pixels after focus changes; compare against
    # the actual accent frame, not a flat background that no longer exists.
    focus_ink = QColor(token('--cw_view_focus_border')).name()
    assert active != focus_ink, ('settings sidebar focus frame', active, focus_ink)
    base_rgb = QColor(expected)
    active_rgb = QColor(active)
    assert max(abs(a - b) for a, b in zip(
        (base_rgb.red(), base_rgb.green(), base_rgb.blue()),
        (active_rgb.red(), active_rgb.green(), active_rgb.blue()))) < 30, (
        'settings sidebar focus frame', active, expected)

if 'filters-surface' in checks or 'slider-endpoints' in checks:
    class OBSBasicFilters(QDialog):
        pass
    class OBSPropertiesView(QScrollArea):
        pass
    filters = OBSBasicFilters()
    filters.resize(600, 500)
    filters_layout = QVBoxLayout(filters)
    properties = OBSPropertiesView(filters)
    properties.setWidgetResizable(True)
    filters_layout.addWidget(properties)
    contents = QWidget()
    contents_layout = QVBoxLayout(contents)
    properties.setWidget(contents)
    filter_slider = QSlider(Qt.Orientation.Horizontal)
    filter_slider.setRange(0, 100)
    filter_slider.setFixedWidth(350)
    contents_layout.addWidget(filter_slider)
    contents_layout.addStretch()
    filters.show()
    app.processEvents()
    if 'filters-surface' in checks:
        image = contents.grab().toImage()
        row_colors = {image.pixelColor(x, image.height() - 15).name()
                      for x in range(8, image.width() - 8)}
        expected = QColor(token('--bg_window')).name()
        assert expected in row_colors, ('filters properties background', expected, sorted(row_colors))
        assert row_colors == {expected}, ('filters default must be texture-free', sorted(row_colors), expected)
    if 'slider-endpoints' in checks:
        # Compare the composite track/handle end caps, not only the white
        # handle: the old sub-page paints a square behind a round minimum thumb.
        for slider in [filter_slider, QSlider(Qt.Orientation.Horizontal)]:
            if slider is not filter_slider:
                slider.setFixedSize(350, 28)
                slider.show()
            # Compare only the visible track end opposite the handle. At an
            # endpoint the handle covers its own near cap, so the far end is
            # the reliable oracle for a flattened square track cap.
            caps_by_side = {0: None, 1: None}
            for value in [50, 0, 100]:
                slider.setValue(value)
                slider.clearFocus()
                slider.setAttribute(Qt.WidgetAttribute.WA_UnderMouse, False)
                app.processEvents()
                option = QStyleOptionSlider()
                slider.initStyleOption(option)
                handle = slider.style().subControlRect(QStyle.ComplexControl.CC_Slider, option,
                    QStyle.SubControl.SC_SliderHandle, slider)
                assert slider.rect().contains(handle), ('slider endpoint bounds', value, handle, slider.rect())
                groove = slider.style().subControlRect(QStyle.ComplexControl.CC_Slider, option,
                    QStyle.SubControl.SC_SliderGroove, slider)
                image = slider.grab().toImage()
                radius = handle.width() // 2
                for side, x0 in enumerate([groove.left(), groove.right() - radius + 1]):
                    cap = {(x, y) for y in range(groove.height()) for x in range(radius)
                           if image.pixelColor(x0 + x, groove.top() + y).alpha() >= 128}
                    if not cap:
                        continue
                    cap_rect = QRect(x0, groove.top(), radius, groove.height())
                    if handle.intersects(cap_rect):
                        continue
                    top = sum(y == 0 for x, y in cap)
                    middle = sum(y == groove.height() // 2 for x, y in cap)
                    assert middle > top, ('slider cap not rounded', value, side, top, middle)
                    if caps_by_side[side] is None:
                        caps_by_side[side] = cap
                    else:
                        difference = len(cap.symmetric_difference(caps_by_side[side]))
                        assert difference <= 2, ('slider endpoint silhouette flattened', value, side, difference)

if 'mixer' in checks:
    mixer = QWidget()
    mixer_layout = QVBoxLayout(mixer)
    control = QPushButton()
    control.setCheckable(True)
    control.setIcon(QIcon(os.path.join(payload['root'], 'icons/colorway/mingcute/selected/volume-high.svg')))
    control.setIconSize(QSize(14, 14))
    control.setFixedSize(24, 22)
    mixer_layout.addWidget(control)
    mixer.show()
    app.processEvents()
    for kind, checked, warning, expected_key in [
        ('mute', False, '', '--cw_icon_volume_high_base'),
        ('mute', True, '', '--cw_mixer_muted'),
        ('mute', False, 'mute-warning', '--cw_mixer_warning'),
        ('mute', False, 'mute-unassigned', '--cw_mixer_warning'),
        ('mute', True, 'mute-warning', '--cw_mixer_warning'),
        ('monitor', False, '', '--cw_icon_headphone_off_base'),
        ('monitor', True, '', '--cw_mixer_monitor'),
    ]:
        for hover, pressed in [(False, False), (True, False), (True, True)]:
            # Mirror both OBS's class flags and the actual QPushButton checked
            # flag. Warning takes precedence even when the button is checked.
            classes = ['btn-' + kind] + (['checked'] if checked else []) + ([warning] if warning else [])
            if hover: classes.append('hover')
            control.setProperty('class', ' '.join(classes))
            control.setChecked(checked)
            control.style().unpolish(control)
            control.style().polish(control)
            option = QStyleOptionButton()
            option.initFrom(control)
            option.state = QStyle.StateFlag.State_Enabled | QStyle.StateFlag.State_Active
            if checked: option.state |= QStyle.StateFlag.State_On
            if hover: option.state |= QStyle.StateFlag.State_MouseOver
            if pressed: option.state |= QStyle.StateFlag.State_Sunken
            option.icon = control.icon()
            option.iconSize = QSize(14, 14)
            image = QImage(control.size(), QImage.Format.Format_ARGB32)
            image.fill(QColor(token('--bg_base')))
            painter = QPainter(image)
            control.style().drawControl(QStyle.ControlElement.CE_PushButton, option, painter, control)
            painter.end()
            path = token(expected_key).removeprefix('url(theme:').removesuffix(')')
            reference = QIcon(os.path.join(payload['root'], path)).pixmap(14, 14).toImage()
            expected = QImage(14, 14, QImage.Format.Format_ARGB32)
            expected.fill(QColor(token('--bg_base')))
            painter = QPainter(expected)
            painter.drawImage(0, 0, reference)
            painter.end()
            # Ignore the border: it can share the semantic glyph's ink.
            # Permit a one-pixel style press offset, not a different glyph.
            mismatches = []
            for dx in [-1, 0, 1]:
                for dy in [-1, 0, 1]:
                    x0 = (image.width() - 14) // 2 + dx
                    y0 = (image.height() - 14) // 2 + dy
                    mismatches.append(sum(max(abs(a-b) for a,b in zip(
                        image.pixelColor(x0+x, y0+y).getRgb()[:3], expected.pixelColor(x,y).getRgb()[:3])) > 12
                        for y in range(14) for x in range(14)))
            assert min(mismatches) <= 4, ('mixer glyph', kind, checked, warning, hover, pressed, min(mismatches))

if 'zoom' in checks:
    zoom = QWidget()
    zoom_layout = QVBoxLayout(zoom)
    for name, kind in [('previewZoomInButton', 'plus'), ('previewZoomOutButton', 'minus')]:
        control = QPushButton()
        control.setObjectName(name)
        control.setProperty('class', 'icon-' + kind)
        control.setIcon(QIcon(os.path.join(payload['root'], 'icons/colorway/mingcute/normal/' + kind + '.svg')))
        control.setIconSize(QSize(8, 8))
        control.setFixedSize(20, 16)
        zoom_layout.addWidget(control)
    zoom.show()
    app.processEvents()
    for control in zoom.findChildren(QPushButton):
        image = control.grab().toImage()
        # Inactive zoom buttons are transparent. Pixel-aligned 8px artwork
        # has crisp full-alpha strokes, unlike the old 24-unit fractional path.
        opaque = sum(image.pixelColor(x, y).alpha() >= 240
                     for y in range(4, 12) for x in range(6, 14))
        assert opaque >= 6, ('zoom opaque strokes', control.objectName(), opaque)
        option = QStyleOptionButton()
        control.initStyleOption(option)
        contents = control.style().subElementRect(QStyle.SubElement.SE_PushButtonContents, option, control)
        assert contents.width() >= 8 and contents.height() >= 8, ('zoom content bounds', contents)

if 'source-outline' in checks:
    class SourceTreeItem(QWidget):
        pass
    row = SourceTreeItem()
    row_layout = QHBoxLayout(row)
    row_layout.setContentsMargins(0, 0, 0, 0)
    row_layout.setSpacing(0)
    row_layout.addWidget(QLabel('Source name'))
    toggles = []
    for kind in ['visibility', 'lock']:
        toggle = QCheckBox()
        toggle.setProperty('class', ['checkbox-icon', 'indicator-' + kind])
        toggle.setSizePolicy(QSizePolicy.Policy.Maximum, QSizePolicy.Policy.Preferred)
        row_layout.addWidget(toggle)
        toggles.append(toggle)
    # Native SourceTree rows can remain 14px high even as OBS padding grows.
    # The generic density-scaled indicator and its border overflow that slot.
    row.setFixedSize(270, 14)
    row.show()
    app.processEvents()
    for toggle in toggles:
        for checked in [False, True]:
            toggle.setChecked(checked)
            opt = QStyleOptionButton()
            toggle.initStyleOption(opt)
            indicator = toggle.style().subElementRect(QStyle.SubElement.SE_CheckBoxIndicator, opt, toggle)
            assert indicator.width() >= 14 and indicator.height() >= 14, ('source indicator missing', indicator)
            assert toggle.rect().contains(indicator), ('source indicator clipping',
                toggle.property('class'), checked, toggle.rect(), indicator)
            assert row.rect().contains(toggle.geometry()), ('source toggle row clipping', toggle.geometry())

if 'source-context' in checks:
    context = QFrame()
    context.setObjectName('contextContainer')
    context_layout = QVBoxLayout(context)
    # OBSBasic.ui gives these buttons resource QIcons, with neither an icon
    # class nor themeID. Seed the same dark-ink failure, not a styled icon-plus.
    controls = []
    for name, glyph in [('sourcePropertiesButton', 'cogs'), ('sourceFiltersButton', 'filter')]:
        control = QPushButton(context)
        control.setObjectName(name)
        control.setIcon(QIcon(os.path.join(payload['root'],
            'icons/colorway/mingcute/selected/' + glyph + '.svg')))
        control.setCheckable(True)
        control.setFocusPolicy(Qt.FocusPolicy.NoFocus)
        control.setFixedSize(120, 40)
        context_layout.addWidget(control)
        controls.append(control)
    context.show()
    app.processEvents()
    is_light = bool(re.search(r"dark:\s*'false'", payload.get('variant', '')))
    is_fairyfloss = token('--primary').lower() == '#ad5877'
    for control in controls:
        for state in ['normal', 'hover', 'pressed', 'checked', 'checked-hover']:
            # Independent explicit expectations for these three palette fixtures.
            light_ink = not is_light if state in ['normal', 'hover'] else (is_light or is_fairyfloss)
            if state == 'checked-hover':
                light_ink = False
            expected = '#e0def4' if light_ink else '#191724'
            # Explicit style states avoid dependence on offscreen window-manager
            # pointer routing, and exercise Qt's render-time icon substitution.
            option = QStyleOptionButton()
            option.initFrom(control)
            option.rect = QRect(0, 0, 120, 40)
            option.state = QStyle.StateFlag.State_Enabled | QStyle.StateFlag.State_Active
            if state in ['hover', 'checked-hover']:
                option.state |= QStyle.StateFlag.State_MouseOver
            if state == 'pressed':
                option.state |= QStyle.StateFlag.State_Sunken
            if state in ['checked', 'checked-hover']:
                option.state |= QStyle.StateFlag.State_On
            option.icon = control.icon()
            option.iconSize = QSize(16, 16)
            image = QImage(120, 40, QImage.Format.Format_ARGB32)
            image.fill(Qt.GlobalColor.transparent)
            painter = QPainter(image)
            control.style().drawControl(QStyle.ControlElement.CE_PushButton, option, painter, control)
            painter.end()
            count = sum(image.pixelColor(x, y).name() == expected
                        for y in range(image.height())
                        for x in range(image.width() // 2 - 12, image.width() // 2 + 12))
            assert count >= 5, ('source context icon', control.objectName(), state, expected, count)

if 'control-glyphs' in checks:
    # OBS Settings can compress spinboxes to 20px despite larger size hints.
    # Subcontrol rectangles must never collide at that actual height.
    for widget_type in [QSpinBox, QDoubleSpinBox]:
        for height in [20, 24, 28]:
            field = widget_type()
            field.setFixedSize(240, height)
            field.show()
            app.processEvents()
            option = QStyleOptionSpinBox()
            field.initStyleOption(option)
            upper = field.style().subControlRect(QStyle.ComplexControl.CC_SpinBox, option,
                                                  QStyle.SubControl.SC_SpinBoxUp, field)
            lower = field.style().subControlRect(QStyle.ComplexControl.CC_SpinBox, option,
                                                  QStyle.SubControl.SC_SpinBoxDown, field)
            assert not upper.intersects(lower), ('spinbox button overlap', widget_type.__name__,
                                                  height, upper, lower)
            assert field.rect().contains(upper) and field.rect().contains(lower), (
                'spinbox button clipped', widget_type.__name__, height, upper, lower)

    # Replay Buffer uses a checkable QGroupBox, not a QCheckBox. An
    # unchecked header must not show the check stroke baked into the
    # MingCute checkbox_line SVG; a checked header needs an accent frame.
    header = QGroupBox('Replay Buffer')
    header.setCheckable(True)
    header.setFixedSize(260, 50)
    header.show()
    for checked in [False, True]:
        header.setChecked(checked)
        app.processEvents()
        option = QStyleOptionGroupBox()
        header.initStyleOption(option)
        rect = header.style().subControlRect(QStyle.ComplexControl.CC_GroupBox, option,
                                             QStyle.SubControl.SC_GroupBoxCheckBox, header)
        rendered = header.grab().toImage()
        colors = []
        for y in range(max(0, rect.top()), min(rendered.height(), rect.bottom() + 1)):
            for x in range(max(0, rect.left()), min(rendered.width(), rect.right() + 1)):
                colors.append(rendered.pixelColor(x, y).name())
        if checked:
            assert colors.count(QColor(token('--primary')).name()) >= 4, (
                'checked group indicator missing accent outline', colors[:30])
        else:
            assert colors.count(QColor(token('--text')).name()) == 0, (
                'unchecked group indicator has a check glyph', colors.count(QColor(token('--text')).name()))

if 'output-track-radio-shape' in checks:
    # OBS Output > Simple > Recording uses QRadioButton simpleFlvTrack1..6
    # in the *visible* simpleFlvTracks stack, not the hidden simpleRecTracks
    # QCheckBox controls. Test exactly that native class and parent hierarchy.
    class OBSBasicSettings(QDialog):
        pass
    dialog = OBSBasicSettings()
    main = QVBoxLayout(dialog)
    panel = QGroupBox('Recording', dialog)
    main.addWidget(panel)
    track_row = QHBoxLayout(panel)
    radio_buttons = []
    for index in range(1, 7):
        radio = QRadioButton(str(index), panel)
        radio.setObjectName('simpleFlvTrack' + str(index))
        radio.setFixedSize(38, 26)
        track_row.addWidget(radio)
        radio_buttons.append(radio)
    radio_buttons[0].setChecked(True)
    dialog.resize(400, 110)
    dialog.show()
    app.processEvents()
    for radio in radio_buttons:
        option = QStyleOptionButton()
        radio.initStyleOption(option)
        bounds = radio.style().subElementRect(QStyle.SubElement.SE_RadioButtonIndicator,
                                               option, radio)
        assert bounds.width() > 10 and bounds.height() > 10, ('unexpected radio bounds', bounds)
        rendered = radio.grab().toImage()
        corner = rendered.pixelColor(bounds.x() + 1, bounds.y() + 1)
        side = rendered.pixelColor(bounds.x(), bounds.y() + bounds.height() // 2)
        contrast = sum(abs(a-b) for a, b in zip(corner.getRgb()[:3], side.getRgb()[:3]))
        assert contrast >= 65, ('OBS Audio Track radio indicator still square',
                                radio.objectName(), contrast, corner.name(), side.name())
    dialog.close()

if 'density-progression' in checks:
    from PyQt6.QtWidgets import QFormLayout, QToolBar, QTabBar, QMenu
    host = QWidget()
    form = QFormLayout(host)
    fields = [QPushButton("Button"), QToolButton(), QComboBox(), QLineEdit("Input"), QSpinBox()]
    fields[1].setText("Tool")
    fields[2].addItem("Dropdown")
    for field in fields:
        form.addRow("Field", field)
    tabs = QTabBar(host)
    tabs.addTab("Tab")
    form.addRow(tabs)
    items = QListWidget(host)
    items.addItem("List row")
    form.addRow(items)
    menu = QMenu(host)
    action = menu.addAction("Menu item")
    menu.ensurePolished()
    host.resize(420,500)
    host.show()
    app.processEvents()
    menu.show()
    app.processEvents()
    heights = [f.minimumHeight() for f in fields] + [
        tabs.tabRect(0).height(), items.sizeHintForRow(0), menu.actionGeometry(action).height()]
    print("DENSITY_HEIGHTS:"+json.dumps(heights),file=sys.stderr)
    host.close()
    menu.close()

if 'control-height-floor' in checks:
    from PyQt6.QtWidgets import QDateTimeEdit, QFormLayout
    class OBSBasicSettings(QDialog):
        pass
    class OBSPropertiesView(QScrollArea):
        pass
    for parent in (QDialog(), OBSBasicSettings(), OBSPropertiesView()):
        panel = QWidget(parent)
        if isinstance(parent, QScrollArea):
            parent.setWidget(panel)
            parent.setWidgetResizable(True)
        else:
            QVBoxLayout(parent).addWidget(panel)
        form = QFormLayout(panel)
        controls = [QPushButton("Apply"), QToolButton(), QComboBox(), QComboBox(),
                    QLineEdit("Filename"), QSpinBox(), QDoubleSpinBox(), QDateTimeEdit()]
        controls[1].setText("Edit")
        controls[2].addItem("Select")
        controls[3].setEditable(True)
        controls[3].addItem("Editable")
        for n, field in enumerate(controls):
            field.setObjectName("height-test-"+str(n))
            form.addRow("Field", field)
        parent.resize(380, 100)
        parent.show()
        app.processEvents()
        for field in controls:
            required = max(24, field.fontMetrics().height()+6)
            print(parent.metaObject().className(), field.metaObject().className(),
                  field.minimumHeight(), field.height(), required, file=sys.stderr)
            assert field.minimumHeight() >= required, ("control minimum height", parent.metaObject().className(), field.metaObject().className(), field.minimumHeight(), required)
            assert field.height() >= required, ("control clipped", field.objectName())
        parent.close()
    from PyQt6.QtWidgets import QToolBar
    class OBSDock(QFrame):
        pass
    dock = OBSDock()
    dock_layout = QVBoxLayout(dock)
    toolbar = QToolBar(dock)
    dock_layout.addWidget(toolbar)
    action = toolbar.addAction("Icon")
    toolbar_button = toolbar.widgetForAction(action)
    dock.show()
    app.processEvents()
    assert toolbar_button.minimumHeight() >= 18, ("compact toolbar control height", toolbar_button.minimumHeight())
    assert toolbar_button.minimumHeight() <= toolbar_button.maximumHeight(), "contradictory toolbar height"
    assert toolbar.rect().contains(toolbar_button.geometry()), ("toolbar clipping", toolbar.rect(), toolbar_button.geometry())
    dock.close()
    # Native control-dock icon buttons are not tiny preview overlay glyphs.
    for name in ("pauseRecordButton", "saveReplayButton", "virtualCamConfigButton"):
        b = QPushButton(); b.setObjectName(name); b.show();app.processEvents()
        assert b.minimumHeight() >= 22, ("control dock icon minimum",name,b.minimumHeight())
        b.close()

if 'transition-dock-combo-height' in checks:
    # The actual OBS main-window selector is QComboBox#transitions inside
    # QFrame#transitionsFrame inside OBSDock#transitionsDock.
    class OBSDock(QFrame):
        pass
    dock = OBSDock()
    dock.setObjectName('transitionsDock')
    dock_layout = QVBoxLayout(dock)
    transitions_frame = QFrame(dock)
    transitions_frame.setObjectName('transitionsFrame')
    dock_layout.addWidget(transitions_frame)
    frame_layout = QVBoxLayout(transitions_frame)
    transitions = QComboBox(transitions_frame)
    transitions.setObjectName('transitions')
    transitions.addItems(['Fade', 'Cut'])
    frame_layout.addWidget(transitions)
    ordinary = QComboBox(dock)
    ordinary.setObjectName('unrelatedCombo')
    dock_layout.addWidget(ordinary)
    class OBSPreviewScalingComboBox(QComboBox):
        pass
    preview_scale = OBSPreviewScalingComboBox(dock)
    preview_scale.setObjectName('previewScalingMode')
    preview_scale.addItems(['Scale to Window', 'Canvas', 'Output'])
    preview_scale.setMinimumHeight(16)
    dock_layout.addWidget(preview_scale)
    dock.show()
    app.processEvents()
    required = max(24, transitions.fontMetrics().height() + 8)
    assert transitions.minimumHeight() >= required, (
        'Scene Transitions dropdown minimum height', transitions.minimumHeight(),
        transitions.sizeHint().height(), required)
    assert ordinary.minimumHeight() >= required, (
        'ordinary OBS dropdown still has a collapsing minimum', ordinary.minimumHeight(), required)
    assert preview_scale.minimumHeight() == 16, (
        'compact preview scaling selector was enlarged', preview_scale.minimumHeight())
    dock.close()

if 'spinbox-housing' in checks:
    for cls in (QSpinBox, QDoubleSpinBox):
        for height in (20,24,32):
            field=cls()
            field.setRange(0,100)
            field.setValue(50)
            field.setFixedSize(240,height)
            field.show()
            app.processEvents()
            opt=QStyleOptionSpinBox()
            field.initStyleOption(opt)
            rects=[field.style().subControlRect(QStyle.ComplexControl.CC_SpinBox,opt,control,field)
                   for control in (QStyle.SubControl.SC_SpinBoxUp,QStyle.SubControl.SC_SpinBoxDown)]
            up,down=rects
            assert up.width()>=18 and up.width()==down.width(), ('spin housing too narrow',cls.__name__,height,up,down)
            assert up.right()<=field.width()-2 and up.top()>=1 and down.bottom()<=field.height()-2, ('spin housing covers outer rim',cls.__name__,height,up,down)
            assert not up.intersects(down), ('spin housing overlap',up,down)
            assert abs(up.height()-down.height())<=1
            assert field.lineEdit().geometry().right()<up.left(), ('editor overlaps stepper',field.lineEdit().geometry(),up)
            # The arrow column is part of the same field, not two inset
            # buttons. Compare its unmarked left edge to the adjacent face.
            field.clearFocus()
            QTest.mouseMove(field,QPoint(20,height//2))
            app.processEvents()
            raster=field.grab().toImage()
            for y in range(up.top()+2,down.bottom()-1):
                left=raster.pixelColor(up.left()-1,y)
                right=raster.pixelColor(up.left()+2,y)
                diff=sum(abs(a-b) for a,b in zip(left.getRgb()[:3],right.getRgb()[:3]))
                assert diff<=9, ('separate stepper face',cls.__name__,height,y,left.name(),right.name(),diff)
            for rect,delta in ((up,1),(down,-1)):
                before=field.value()
                QTest.mouseClick(field,Qt.MouseButton.LeftButton,pos=rect.center())
                assert abs(field.value()-(before+delta*field.singleStep()))<.001, ('stepper click failed',cls.__name__,height,delta)
            field.close()

if 'control-polish' in checks:
    # At 16–20px, a 5px radius looks almost square. Require a clearly
    # transparent/parent-filled diagonal corner, not merely a radius declaration.
    checkbox = QCheckBox('Track 1')
    checkbox.setFixedSize(100, 23)
    checkbox.show()
    app.processEvents()
    option = QStyleOptionButton()
    checkbox.initStyleOption(option)
    rect = checkbox.style().subElementRect(QStyle.SubElement.SE_CheckBoxIndicator, option, checkbox)
    pixels = checkbox.grab().toImage()
    corner = pixels.pixelColor(rect.x() + 1, rect.y() + 1)
    surface = pixels.pixelColor(checkbox.width() - 1, checkbox.height() - 1)
    separation = sum(abs(a-b) for a, b in zip(corner.getRgb()[:3], surface.getRgb()[:3]))
    assert separation < 30, ('checkbox corner is visually square', separation, corner.name(), surface.name())

    # Render at the actual compact minimum rather than forcing a height
    # that conflicts with the theme's minimum. Inspect each native arrow
    # subcontrol independently; the old paths rendered tiny glyphs.
    spin = QSpinBox()
    spin.ensurePolished()
    spin.setFixedSize(260, max(24, spin.minimumHeight()))
    spin.show()
    app.processEvents()
    pixels = spin.grab().toImage()
    polarity = 'selected' if 'selected.svg' in token('--cw_spin_chevron_up') else 'normal'
    color = QColor('#191724' if polarity == 'selected' else '#e0def4')
    bounds = []
    opt = QStyleOptionSpinBox()
    spin.initStyleOption(opt)
    for control in (QStyle.SubControl.SC_SpinBoxUp, QStyle.SubControl.SC_SpinBoxDown):
        r = spin.style().subControlRect(QStyle.ComplexControl.CC_SpinBox, opt, control, spin).intersected(spin.rect())
        top, bottom = r.top(), r.bottom() + 1
        marks = [(x, y) for y in range(top, bottom) for x in range(r.left(), r.right()+1)
                 if sum(abs(a - b) for a, b in zip(
                     pixels.pixelColor(x, y).getRgb()[:3], color.getRgb()[:3])) < 85]
        span = max((x for x, y in marks), default=-1) - min((x for x, y in marks), default=0) + 1
        assert len(marks) >= 2 and 3 <= span <= 6, ('incorrect small spinbox chevron', top, len(marks), span)
        bounds.append((min(x for x, y in marks), max(x for x, y in marks), span))
    assert abs(bounds[0][2] - bounds[1][2]) <= 1, ('spin chevrons unequal', bounds)

if 'hover-feedback' in checks:
    # Compare final Qt-rasterized appearance rather than only QSS declarations.
    # The no-op generated icon tool styles used to paint the same pixels
    # for normal and hovered states (checked and unchecked).
    hover_host = QWidget()
    hover_host.setFixedSize(280, 300)
    hover_layout = QVBoxLayout(hover_host)
    hover_widgets = []
    for name in ('classed-tool', 'theme-id-tool', 'combo', 'line'):
        if name in ('classed-tool', 'theme-id-tool'):
            widget = QToolButton(hover_host)
            widget.setText(name)
            widget.setCheckable(True)
            if name == 'classed-tool':
                widget.setProperty('class', ['icon-plus'])
            else:
                widget.setProperty('themeID', 'addIconSmall')
        elif name == 'combo':
            widget = QComboBox(hover_host)
            widget.addItems(['One', 'Two'])
        else:
            widget = QLineEdit('Input', hover_host)
        widget.setFixedSize(190, 38)
        hover_layout.addWidget(widget)
        hover_widgets.append((name, widget))
    # The rest of this probe already has visible top-level windows at (0,0).
    # Put the hover fixture elsewhere and bring it forward, or Qt directs
    # QTest.mouseMove to the obscuring window and silently reports no hover.
    hover_host.move(410, 180)
    hover_host.show()
    hover_host.raise_()
    hover_host.activateWindow()
    app.processEvents()
    for name, widget in hover_widgets:
        for checked in ([False, True] if isinstance(widget, QToolButton) else [False]):
            if isinstance(widget, QToolButton):
                widget.setChecked(checked)
            QTest.mouseMove(hover_host, QPoint(275, 295))
            app.processEvents()
            normal = widget.grab().toImage()
            QTest.mouseMove(widget, QPoint(widget.width() // 2, widget.height() // 2))
            app.processEvents()
            assert widget.underMouse(), ('Qt hover fixture did not receive pointer', name)
            hovered = widget.grab().toImage()
            changed = sum(
                sum(abs(a - b) for a, b in zip(
                    normal.pixelColor(x, y).getRgb()[:3],
                    hovered.pixelColor(x, y).getRgb()[:3])) > 15
                for y in range(widget.height())
                for x in range(widget.width()))
            assert changed >= 40, ('hover is visually unchanged', name, checked, changed)
    hover_host.close()

if 'view-focus-geometry' in checks:
    from PyQt6.QtWidgets import QTreeWidget,QTreeWidgetItem,QTableWidget,QTableWidgetItem
    host=QWidget()
    host.resize(360,350)
    layout=QVBoxLayout(host)
    sink=QPushButton('Other control')
    layout.addWidget(sink)
    listing=QListWidget()
    listing.addItems(['Scene A','Scene B'])
    tree=QTreeWidget()
    tree.setHeaderHidden(True)
    tree.addTopLevelItem(QTreeWidgetItem(['Filter A']))
    table=QTableWidget(2,1)
    table.setItem(0,0,QTableWidgetItem('Value'))
    for view in [listing,tree,table]:
        layout.addWidget(view)
    host.show()
    host.activateWindow()
    app.processEvents()
    for view in [listing,tree,table]:
        sink.setFocus()
        app.processEvents()
        before=view.viewport().geometry()
        idle=view.grab().toImage().pixelColor(0,view.height()//2).name()
        view.setFocus()
        app.processEvents()
        assert view.hasFocus()
        after=view.viewport().geometry()
        assert before==after, ('view focus shifts content',type(view).__name__,before.getRect(),after.getRect())
        focused=view.grab().toImage().pixelColor(0,view.height()//2).name()
        assert focused==QColor(token('--cw_view_focus_border')).name(), ('view focus cue missing',focused)
        assert focused!=idle, ('view focus cue indistinguishable',focused)
        inner=view.grab().toImage().pixelColor(1,view.height()//2).name()
        assert inner!=focused, ('view focus frame unnecessarily thick',type(view).__name__,inner)
    host.close()

if 'material-row-focus' in checks:
    from PyQt6.QtWidgets import QTreeWidget,QTreeWidgetItem
    host=QWidget()
    host.setFixedSize(360,280)
    host.move(410,180)
    layout=QVBoxLayout(host)
    sink=QPushButton('Other control')
    layout.addWidget(sink)
    listing=QListWidget()
    listing.addItems(['Scene A','Scene B'])
    tree=QTreeWidget()
    tree.setHeaderHidden(True)
    tree.addTopLevelItems([QTreeWidgetItem(['Filter A']),QTreeWidgetItem(['Filter B'])])
    for view in [listing,tree]:
        view.setMouseTracking(True)
        layout.addWidget(view)
    host.show()
    host.raise_()
    host.activateWindow()
    app.processEvents()
    for view in [listing,tree]:
        if view is listing:
            view.setCurrentRow(0)
            rect=view.visualItemRect(view.item(0))
        else:
            view.setCurrentItem(view.topLevelItem(0))
            rect=view.visualItemRect(view.topLevelItem(0))
        x=rect.right()-24
        def sample():
            app.processEvents()
            im=view.viewport().grab().toImage()
            return [im.pixelColor(x,y).name() for y in range(rect.top()+2,rect.bottom()-1)]
        sink.setFocus()
        QTest.mouseMove(host,QPoint(358,278))
        idle=sample()
        assert len(set(idle))>1, ('selected row missing relief',type(view).__name__,idle)
        view.setFocus()
        focused=sample()
        assert focused==idle, ('focused row loses material shading',type(view).__name__,idle,focused)
        QTest.mouseMove(view.viewport(),QPoint(x,rect.center().y()))
        hovered=sample()
        assert len(set(hovered))>1, ('hovered selected row loses material shading',type(view).__name__,hovered)
        assert hovered!=focused, 'selected hover lacks feedback'
    # Native source index widgets use neutral text and icons on a distinct
    # tinted selection. The generic material rule must not replace that.
    listing.setObjectName('sources')
    listing.style().unpolish(listing)
    listing.style().polish(listing)
    listing.setCurrentRow(0)
    rect=listing.visualItemRect(listing.item(0))
    x=rect.right()-24
    for focused in [False,True]:
        (listing if focused else sink).setFocus()
        for hovered in [False,True]:
            if hovered:
                QTest.mouseMove(listing.viewport(),QPoint(x,rect.center().y()))
            else:
                QTest.mouseMove(host,QPoint(358,278))
            app.processEvents()
            paint=listing.viewport().grab().toImage().pixelColor(x,rect.center().y()).name()
            assert paint==QColor(token('--cw_source_selected')).name(), ('source selection tint changed',focused,hovered,paint)
    host.close()

if 'material-tab-focus' in checks:
    host=QWidget()
    host.setFixedSize(400,120)
    host.move(410,180)
    layout=QVBoxLayout(host)
    tabs=QTabBar()
    tabs.addTab('General')
    tabs.addTab('Appearance')
    sink=QPushButton('Other control')
    layout.addWidget(tabs)
    layout.addWidget(sink)
    host.show()
    host.raise_()
    host.activateWindow()
    app.processEvents()
    sink.setFocus()
    QTest.mouseMove(host,QPoint(398,118))
    app.processEvents()
    rect=tabs.tabRect(0)
    def sample():
        im=tabs.grab().toImage()
        return [im.pixelColor(rect.left()+8,y).name() for y in range(rect.top()+4,rect.bottom()-3)]
    idle=sample()
    assert len(set(idle))>1, ('selected material tab has no relief',idle)
    tabs.setFocus()
    app.processEvents()
    assert tabs.hasFocus()
    focused=sample()
    assert focused==idle, ('keyboard focus flattens selected material tab',idle,focused)
    for index in (0,1):
        rect=tabs.tabRect(index)
        point=QPoint(rect.left()+8,rect.center().y())
        QTest.mouseMove(tabs,point)
        QTest.mousePress(tabs,Qt.MouseButton.LeftButton,pos=point)
        app.processEvents()
        image=tabs.grab().toImage()
        assert image.pixelColor(point).name()==QColor(token('--cw_soft_activeMid')).name(), ('material pressed tab center',index,image.pixelColor(point).name(),token('--cw_soft_activeMid'))
        QTest.mouseRelease(tabs,Qt.MouseButton.LeftButton,pos=point)
        app.processEvents()
    host.close()

if 'material-tab-caps' in checks:
    for shape in (QTabBar.Shape.RoundedNorth, QTabBar.Shape.RoundedSouth):
        host=QWidget(); host.resize(400,140); host.move(410,180)
        layout=QVBoxLayout(host)
        tabs=QTabBar(); tabs.setShape(shape)
        tabs.addTab('Selected'); tabs.addTab('Inactive')
        sink=QPushButton('Other control')
        layout.addWidget(tabs); layout.addWidget(sink)
        host.show(); host.raise_(); host.activateWindow(); app.processEvents()
        sink.setFocus(); QTest.mouseMove(host,QPoint(398,138)); app.processEvents()
        initial=[tabs.tabRect(i).size() for i in (0,1)]
        for selected in (0,1):
            tabs.setCurrentIndex(selected); app.processEvents()
            image=tabs.grab().toImage()
            for i in (0,1):
                rect=tabs.tabRect(i)
                active=(i==selected)
                center=image.pixelColor(rect.left()+8,rect.center().y()).name()
                want=token('--cw_soft_activeMid' if active else '--cw_soft_raisedMid')
                assert center==QColor(want).name(), ('tab material center',shape,i,active,center,want)
                x=rect.center().x()
                top=image.pixelColor(x,rect.top()).name()
                bottom=image.pixelColor(x,rect.bottom()).name()
                topExpected=token('--cw_soft_activeDark' if active else '--cw_soft_raisedRimLight')
                bottomExpected=token('--cw_soft_activeLight' if active else '--cw_soft_raisedRimDark')
                assert top==QColor(topExpected).name() and bottom==QColor(bottomExpected).name(), ('full tab rims',shape,i,active,top,bottom,topExpected,bottomExpected)
            assert [tabs.tabRect(i).size() for i in (0,1)]==initial, ('tab selection changed geometry',shape)
        tabs.setTabEnabled(0,False); app.processEvents()
        rect=tabs.tabRect(0)
        assert tabs.grab().toImage().pixelColor(rect.left()+8,rect.center().y()).name()==QColor(token('--cw_soft_disabledFace')).name(), 'disabled tab face'
        host.close()

if 'pressed-tab-ink' in checks:
    from collections import Counter
    host = QWidget()
    host.setFixedSize(400,100)
    host.move(410,180)
    layout = QVBoxLayout(host)
    tabs = QTabBar()
    tabs.addTab('General')
    tabs.addTab('Appearance')
    layout.addWidget(tabs)
    host.show()
    host.raise_()
    app.processEvents()
    for index in (0,1):
        rect = tabs.tabRect(index)
        point = QPoint(rect.left()+8,rect.center().y())
        QTest.mouseMove(tabs,point)
        QTest.mousePress(tabs,Qt.MouseButton.LeftButton,pos=point)
        app.processEvents()
        image=tabs.grab().toImage()
        assert image.pixelColor(point).name()==QColor(token('--tab_bg_down')).name(), ('pressed tab fill',index)
        pixels=Counter(image.pixelColor(x,y).name() for y in range(rect.top()+4,rect.bottom()-3) for x in range(rect.left()+4,rect.right()-3))
        ink=QColor(token('--on_primary')).name()
        # Font subpixel antialiasing need not produce exact RGB ink pixels.
        def luma(hex_color):
            c=QColor(hex_color)
            def linear(x): return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
            return sum(w*linear(x) for w,x in zip((.2126,.7152,.0722),(c.redF(),c.greenF(),c.blueF())))
        bg=luma(token('--tab_bg_down'))
        def ratio(color):
            fg=luma(color)
            return (max(fg,bg)+.05)/(min(fg,bg)+.05)
        assert ratio(ink)>=4.5
        visible=sum(n for color,n in pixels.items() if ratio(color)>=3)
        assert visible>=5, ('pressed tab label disappears',index,ink,visible,pixels.most_common(3))
        QTest.mouseRelease(tabs,Qt.MouseButton.LeftButton,pos=point)
    host.close()

if 'pressed-button-feedback' in checks:
    host = QWidget()
    host.setFixedSize(280, 100)
    host.move(410,180)
    layout = QVBoxLayout(host)
    regular = QPushButton('Toggle')
    regular.setCheckable(True)
    regular.setChecked(True)
    regular.setFocusPolicy(Qt.FocusPolicy.NoFocus)
    regular.setFixedSize(220,36)
    layout.addWidget(regular)
    host.show()
    host.raise_()
    app.processEvents()
    QTest.mouseMove(regular,QPoint(25,18))
    app.processEvents()
    assert regular.underMouse()
    assert regular.grab().toImage().pixelColor(25,18).name()==QColor(token('--primary_light')).name()
    QTest.mousePress(regular,Qt.MouseButton.LeftButton,pos=QPoint(25,18))
    app.processEvents()
    assert regular.isDown() and regular.isChecked()
    pressed=regular.grab().toImage().pixelColor(25,18).name()
    assert pressed==QColor(token('--primary')).name(), ('checked hover masks pressed fill',pressed,token('--primary'))
    QTest.mouseRelease(regular,Qt.MouseButton.LeftButton,pos=QPoint(25,18))
    assert not regular.isChecked()
    host.close()

if 'multiline-focus' in checks:
    from PyQt6.QtWidgets import QTextEdit, QPlainTextEdit
    host=QWidget()
    host.setFixedSize(360,280)
    host.move(410,180)
    layout=QVBoxLayout(host)
    sink=QPushButton('Other control')
    layout.addWidget(sink)
    editors=[QTextEdit(),QPlainTextEdit()]
    for editor in editors:
        editor.setPlainText('Editable text')
        editor.setFixedSize(300,90)
        layout.addWidget(editor)
    host.show()
    host.raise_()
    host.activateWindow()
    app.processEvents()
    for editor in editors:
        def sample():
            app.processEvents()
            image=editor.grab().toImage()
            return image.pixelColor(220,45).name(),image.pixelColor(1,45).name(),editor.palette().color(QPalette.ColorRole.Text).name()
        sink.setFocus()
        QTest.mouseMove(host,QPoint(350,270))
        assert sample()[0]==QColor(token('--input_bg')).name()
        QTest.mouseMove(editor.viewport(),QPoint(220,40))
        assert editor.underMouse()
        assert sample()[0]==QColor(token('--input_bg_hover')).name()
        editor.setFocus()
        assert editor.hasFocus()
        expected=tuple(QColor(token(k)).name() for k in ('--input_bg_focus','--cw_input_focus_border','--on_input_focus'))
        assert sample()==expected, ('multiline focused hover paint',type(editor).__name__,sample(),expected)
        QTest.mouseMove(host,QPoint(350,270))
        assert sample()==expected, ('multiline focused paint',type(editor).__name__,sample(),expected)
        editor.setReadOnly(True)
        editor.style().unpolish(editor)
        editor.style().polish(editor)
        assert sample()[0]==QColor(token('--bg_base')).name(), 'read-only editor lost content surface'
        sink.setFocus()
        assert sample()[0]==QColor(token('--bg_base')).name()
    host.close()

if 'input-surface-hover' in checks:
    host = QWidget()
    host.setFixedSize(260, 160)
    layout = QVBoxLayout(host)
    line = QLineEdit('Input', host)
    combo = QComboBox(host)
    combo.addItems(['One', 'Two'])
    focus_sink = QPushButton('Other control', host)
    for widget in (line, combo, focus_sink):
        widget.setFixedSize(210, 32)
        layout.addWidget(widget)
    host.move(410, 180)
    host.show()
    host.raise_()
    host.activateWindow()
    app.processEvents()
    for widget in (line, combo):
        focus_sink.setFocus()
        QTest.mouseMove(host, QPoint(258, 158))
        app.processEvents()
        def sample():
            image = widget.grab().toImage()
            return image.pixelColor(140, image.height() // 2).name()
        idle = sample()
        assert idle == QColor(token('--input_bg')).name(), ('idle input fill', idle)
        QTest.mouseMove(widget, QPoint(140, 16))
        app.processEvents()
        assert widget.underMouse(), 'input hover fixture did not receive pointer'
        hover = sample()
        assert hover == QColor(token('--input_bg_hover')).name(), ('hover input fill', hover)
        assert hover != idle, ('input fill unchanged on hover', hover)
        widget.setFocus()
        app.processEvents()
        assert widget.hasFocus() and widget.underMouse()
        focused_hover = sample()
        assert focused_hover == QColor(token('--input_bg_focus')).name(), ('hover overrides focused input fill', type(widget).__name__, focused_hover, token('--input_bg_focus'))
        border = widget.grab().toImage().pixelColor(1, widget.height() // 2).name()
        assert border == QColor(token('--cw_input_focus_border')).name(), ('hover overrides focused input border', type(widget).__name__, border)
        QTest.mouseMove(host, QPoint(258, 158))
        app.processEvents()
        focused = sample()
        assert focused == QColor(token('--input_bg_focus')).name(), ('focused input fill', focused)
        assert focused != hover, ('input focus fill unchanged', focused)
    host.close()

if 'text-room' in checks:
    # Reproduce compact source context buttons with no Aftermarket loaded.
    # Measure native style content, not the entire painted widget rectangle.
    host = QWidget()
    host.setObjectName('contextContainer')
    button = QPushButton('Filters', host)
    button.setObjectName('sourceFiltersButton')
    button.ensurePolished()
    # Leave room for the native icon and a compact border/padding budget.
    button.setIcon(QIcon(token('--cw_icon_plus_base').removeprefix('url(').removesuffix(')')))
    button.setIconSize(QSize(16, 16))
    text = button.fontMetrics().horizontalAdvance(button.text())
    button.resize(text + 16 + 4 + 20, button.sizeHint().height())
    opt = QStyleOptionButton()
    button.initStyleOption(opt)
    content = button.style().subElementRect(QStyle.SubElement.SE_PushButtonContents, opt, button)
    assert content.width() >= text + 16 + 4, ('source context text loses room to theme padding', content.width(), text, button.width())

    regular = QPushButton('Apply changes')
    regular.ensurePolished()
    text = regular.fontMetrics().horizontalAdvance(regular.text())
    regular.resize(text + 24, regular.sizeHint().height())
    opt = QStyleOptionButton()
    regular.initStyleOption(opt)
    content = regular.style().subElementRect(QStyle.SubElement.SE_PushButtonContents, opt, regular)
    assert content.width() >= text, ('button text loses room to theme padding', content.width(), text, regular.width())

    class ProbeTabs(QTabBar):
        def visibleText(self, index):
            opt = QStyleOptionTab()
            self.initStyleOption(opt, index)
            return opt.text
    tabs = ProbeTabs()
    tabs.setUsesScrollButtons(False)
    tabs.setElideMode(Qt.TextElideMode.ElideMiddle)
    tabs.addTab('Monitoring')
    tabs.addTab('Properties')
    tabs.addTab('FX')
    tabs.ensurePolished()
    tabs.setExpanding(False)
    tabs.resize(350, tabs.sizeHint().height())
    tabs.show()
    app.processEvents()
    assert all(tabs.visibleText(i) == tabs.tabText(i) for i in range(tabs.count())), ('tab text shortened with spare bar space', [(tabs.tabRect(i).width(), tabs.visibleText(i)) for i in range(tabs.count())])
    tabs.setExpanding(True)
    # Each label gets its actual font width plus compact spacing.
    widths = [tabs.fontMetrics().horizontalAdvance(tabs.tabText(i)) for i in range(tabs.count())]
    tabs.resize(sum(widths) + 3 * 16, tabs.sizeHint().height())
    tabs.show()
    app.processEvents()
    assert all(tabs.visibleText(i) == tabs.tabText(i) for i in range(tabs.count())), ('tab text shortened unnecessarily', [(tabs.tabRect(i).width(), tabs.visibleText(i)) for i in range(tabs.count())])
    tabs.setCurrentIndex(1)
    app.processEvents()
    assert all(tabs.visibleText(i) == tabs.tabText(i) for i in range(tabs.count())), 'changing selected tab must not shorten the labels'
    tabs.resize(100, tabs.height())
    app.processEvents()
    assert any(tabs.visibleText(i) != tabs.tabText(i) for i in range(tabs.count())), 'genuinely narrow tabs still elide'
    tabs.resize(350, tabs.height())
    app.processEvents()
    assert all(tabs.visibleText(i) == tabs.tabText(i) for i in range(tabs.count())), 'full tabs restore when widened'
    tabs.close()

if 'status-labels' in checks:
    # Native generic text classes must coexist with the more specific
    # InfoChip class pairs. Exercise Qt's actual property-selector cascade.
    host=QWidget()
    layout=QVBoxLayout(host)
    labels=[]
    for role in ['muted','bright','warning','danger','success']:
        label=QLabel('Status label')
        label.setProperty('class',['text-'+role])
        layout.addWidget(label)
        labels.append((label,'--on_status_'+role))
    for role in ['warning','danger','success']:
        label=QLabel('Chip label')
        label.setProperty('class',['bg-'+role,'text-'+role])
        label.setFixedSize(240,28)
        layout.addWidget(label)
        labels.append((label,'--chip_fg_'+role))
    host.show()
    app.processEvents()
    for label,expected in labels:
        actual=label.palette().color(QPalette.ColorRole.WindowText).name()
        assert actual==QColor(token(expected)).name(), ('status label cascade',expected,actual,token(expected))
        if expected.startswith('--chip_fg_'):
            background='--chip_bg_'+expected.removeprefix('--chip_fg_')
            image=label.grab().toImage()
            assert image.pixelColor(200,14).name()==QColor(token(background)).name(), (
                'status chip background',background,image.pixelColor(200,14).name(),token(background))
    host.close()

if 'semantic-controls' in checks:
    semantic_host=QWidget()
    semantic_host.setFixedSize(280,80)
    semantic_host.move(410,180)
    semantic_host.show()
    semantic_host.raise_()
    semantic_host.activateWindow()
    app.processEvents()
    for widget_id, role in [('streamButton','live'), ('recordButton','recording'),
                            ('replayBufferButton','live'), ('virtualCamButton','live')]:
        control = QPushButton('Active control',semantic_host)
        control.setObjectName(widget_id)
        control.setProperty('class', ['state-active'])
        control.setFocusPolicy(Qt.FocusPolicy.NoFocus)
        control.setFixedSize(240,44)
        control.show()
        QTest.mouseMove(semantic_host,QPoint(275,75))
        app.processEvents()
        image = control.grab().toImage()
        ink = QColor(token('--cw_'+role+'_ink'))
        assert control.palette().color(QPalette.ColorRole.ButtonText).name() == ink.name(), (
            'semantic active label',widget_id,control.palette().color(QPalette.ColorRole.ButtonText).name(),ink.name())
        # Read pixels well inside the gradient, away from text and icon.
        def luminance(color):
            def linear(v):
                return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
            return sum(linear(v)*w for v,w in zip((color.redF(),color.greenF(),color.blueF()),(.2126,.7152,.0722)))
        for y in [8,22,35]:
            sample=image.pixelColor(190,y)
            a,b=luminance(sample),luminance(ink)
            ratio=(max(a,b)+.05)/(min(a,b)+.05)
            assert ratio>=4.45, ('semantic active gradient',widget_id,y,sample.name(),ink.name(),ratio)
        QTest.mouseMove(control,QPoint(150,22))
        app.processEvents()
        assert control.underMouse()
        image=control.grab().toImage()
        assert image.pixelColor(190,22).name()==QColor(token('--button_bg_hover')).name(), (
            'semantic hover surface',widget_id,image.pixelColor(190,22).name())
        control.close()
    semantic_host.close()

if 'material-mixer-text' in checks:
    class VolumeControl(QWidget):
        pass
    volume=VolumeControl()
    label=QLabel('-7.5 dB',volume)
    label.setObjectName('volLabel')
    label.resize(100,24)
    volume.show()
    app.processEvents()
    actual=label.palette().color(QPalette.ColorRole.WindowText)
    expected=QColor(token('--on_status_text'))
    assert actual.name()==expected.name(), ('native mixer dB ink',actual.name(),expected.name())
    volume.close()

if 'button-capsule' in checks:
    # Real Qt paint on a known contrasting parent. Use the outside silhouette,
    # rather than the declared radius (Qt can discard oversized radii).
    host=QWidget()
    host.setObjectName("capsuleProbe")
    host.setStyleSheet("QWidget#capsuleProbe { background: #ff00ff; }")
    layout=QVBoxLayout(host)
    for cls in (QPushButton,QToolButton):
        for h in (24,32,44):
            b=cls(host)
            b.setFixedSize(220,h)
            b.setFocusPolicy(Qt.FocusPolicy.NoFocus)
            layout.addWidget(b)
    host.resize(260,300)
    host.show()
    app.processEvents()
    QTest.mouseMove(host,QPoint(1,1))
    app.processEvents()
    raster=host.grab().toImage()
    def inset(b,y):
        for x in range(b.width()//2):
            c=raster.pixelColor(b.x()+x,b.y()+y)
            if c.name()!="#ff00ff":return x
        return b.width()//2
    for b in host.findChildren(QPushButton)+host.findChildren(QToolButton):
        h=b.height()
        center=inset(b,h//2)
        # At ~one quarter of the height a round end is still visibly curved.
        # At the outer top edge, the inset should approach the half-height.
        top=next(inset(b,y) for y in range(4) if inset(b,y)<b.width()//2)
        assert top-center>=6, ('button end too flat',b.metaObject().className(),h,center,top)
    host.close()

if 'tool-button-proportion' in checks:
    host=QWidget()
    layout=QHBoxLayout(host)
    layout.setContentsMargins(4,4,4,4)
    layout.setSpacing(4)
    buttons=[]
    for value in ('−10','icon-media-play','icon-media-stop','+10','icon-media-next','icon-refresh'):
        b=QToolButton(host)
        b.setAutoRaise(True)
        if value.startswith('icon-'): b.setProperty('class',[value])
        else:
            b.setText(value)
            b.setToolButtonStyle(Qt.ToolButtonStyle.ToolButtonTextOnly)
        layout.addWidget(b)
        buttons.append(b)
    layout.addStretch()
    host.show()
    app.processEvents()
    for width in (300,630):
        host.resize(width,90)
        app.processEvents()
        print('PROPORTIONS',width,host.width(),[(b.text(),b.width(),b.height()) for b in buttons],file=sys.stderr)
        for b in buttons:
            assert b.width()>=b.height()-1, ('squished tool button',width,b.text(),b.width(),b.height())
            if b.text():
                assert b.width()>=b.fontMetrics().horizontalAdvance(b.text())+4, ('squeezed text',b.text(),b.width())
        assert layout.minimumSize().width()<=host.width(), ('layout overflow',width,layout.minimumSize().width())
    text_host=QWidget()
    text_layout=QHBoxLayout(text_host)
    text=QToolButton(text_host)
    text.setText("Resolve and restart")
    text.setToolButtonStyle(Qt.ToolButtonStyle.ToolButtonTextOnly)
    text_layout.addWidget(text)
    text_layout.addStretch()
    text_host.show()
    app.processEvents()
    assert text.width()>text.height()+8 and text.width()>=text.fontMetrics().horizontalAdvance(text.text())+4
    text_host.close()
    host.close()
    # Compact contexts deliberately keep existing sizing. A broad min-width
    # must not enlarge controls whose width is constrained by their owner.
    class OBSDock(QWidget):
        pass
    compact=OBSDock()
    compact_layout=QVBoxLayout(compact)
    toolbar=QToolBar(compact)
    compact_layout.addWidget(toolbar)
    toolbar_button=QToolButton(toolbar)
    toolbar_button.setProperty('class',['icon-plus'])
    toolbar.addWidget(toolbar_button)
    tab=QTabBar(compact)
    compact_layout.addWidget(tab)
    tabbutton=QToolButton(tab)
    tabbutton.setProperty('class',['icon-plus'])
    strip=QWidget(compact)
    strip.setObjectName('UnsceneTabStrip')
    compact_layout.addWidget(strip)
    strip_layout=QHBoxLayout(strip)
    narrow=QToolButton(strip)
    narrow.setFixedSize(18,24)
    strip_layout.addWidget(narrow)
    table=QTableView(compact)
    compact_layout.addWidget(table)
    calendar=QCalendarWidget(compact)
    compact_layout.addWidget(calendar)
    table_tool=QToolButton(table)
    table_tool.setFixedWidth(19)
    calendar_tool=QToolButton(calendar)
    calendar_tool.setFixedWidth(21)
    compact.show()
    app.processEvents()
    print('COMPACT',[(b.width(),b.height(),b.minimumWidth()) for b in (toolbar_button,tabbutton,narrow,table_tool,calendar_tool)],file=sys.stderr)
    assert toolbar_button.minimumWidth()==0 and toolbar_button.minimumWidth()<=toolbar_button.maximumWidth()
    assert tabbutton.minimumWidth()==16
    for b,width in [(narrow,18),(table_tool,19),(calendar_tool,21)]:
        assert b.minimumWidth()==width and b.maximumWidth()==width and b.width()==width
    compact.close()

if 'compact-tab-actions' in checks:
    host=QWidget()
    host.setObjectName("UnsceneTabStrip")
    host.setStyleSheet("QWidget#UnsceneTabStrip { background: #ff00ff; }")
    box=QHBoxLayout(host)
    for width,height in [(18,24),(22,26),(28,30)]:
        b=QToolButton(host)
        b.setAutoRaise(True)
        b.setFixedSize(width,height)
        box.addWidget(b)
    host.show()
    host.activateWindow()
    app.processEvents()
    QTest.mouseMove(host,QPoint(1,1))
    for b in host.findChildren(QToolButton):
        b.clearFocus()
        for state in ("idle","hover","press","focus","disabled"):
            if state=="hover": QTest.mouseMove(b,b.rect().center())
            if state=="press": QTest.mousePress(b,Qt.MouseButton.LeftButton,pos=b.rect().center())
            if state=="focus":
                QTest.mouseRelease(b,Qt.MouseButton.LeftButton,pos=b.rect().center())
                QTest.mouseMove(host,QPoint(1,1))
                b.setFocus()
            if state=="disabled": b.setEnabled(False)
            app.processEvents()
            raster=host.grab().toImage()
            def at(x,y): return raster.pixelColor(b.x()+x,b.y()+y).name()
            w,h=b.width(),b.height()
            assert all(at(x,y)=="#ff00ff" for x,y in [(1,1),(w-2,1),(1,h-2),(w-2,h-2)]), ('square compact tab action',w,h,state)
            assert at(w//2,h//2)!="#ff00ff", ('missing button face',w,h,state)
        b.setEnabled(True)
        b.clearFocus()
    host.close()

if 'compact-button-material' in checks:
    host=QWidget()
    host.setFixedSize(360,180)
    host.move(410,180)
    layout=QVBoxLayout(host)
    push=QPushButton('',host)
    tool=QToolButton(host)
    for button in (push,tool):
        button.setFixedSize(280,26)
        layout.addWidget(button)
    host.show()
    host.raise_()
    host.activateWindow()
    app.processEvents()
    def grab(w):
        app.processEvents()
        return w.grab().toImage()
    def lum(c):
        def lin(v):return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
        return sum(lin(v)*w for v,w in zip((c.redF(),c.greenF(),c.blueF()),(.2126,.7152,.0722)))
    def contrast(a,b):
        x,y=lum(a),lum(b)
        return (max(x,y)+.05)/(min(x,y)+.05)
    def delta(a,b):return sum(abs(x-y) for x,y in zip(a.getRgb()[:3],b.getRgb()[:3]))
    for button in (push,tool):
        QTest.mouseMove(host,QPoint(350,175))
        button.clearFocus()
        idle=grab(button)
        # The center band is uniform even on long compact controls.
        assert delta(idle.pixelColor(75,13),idle.pixelColor(220,13))<=2, ('uneven compact idle bed',button.metaObject().className())
        # Preserve the original palette face, but keep its contour near
        # the perimeter rather than sculpting the whole short axis.
        for y in (6,8,13,18,19):
            assert delta(idle.pixelColor(140,y),idle.pixelColor(140,13))<=2, ('idle bevel too broad',button.metaObject().className(),y)
        QTest.mouseMove(button,QPoint(140,13))
        hover=grab(button)
        assert button.underMouse()
        assert delta(hover.pixelColor(75,13),hover.pixelColor(220,13))<=2, ('uneven compact hover bed',button.metaObject().className())
        for y in (6,8,13,18,19):
            assert delta(hover.pixelColor(140,y),hover.pixelColor(140,13))<=2, ('hover bevel too broad',button.metaObject().className(),y)
        assert delta(idle.pixelColor(140,13),hover.pixelColor(140,13))>=8, 'weak compact hover'
        assert lum(hover.pixelColor(140,2))>lum(hover.pixelColor(140,23)), 'hover must retain raised relief'
        QTest.mousePress(button,Qt.MouseButton.LeftButton,pos=QPoint(140,13))
        pressed=grab(button)
        assert lum(pressed.pixelColor(140,4))<lum(pressed.pixelColor(140,21)), 'press must reverse relief'
        QTest.mouseRelease(button,Qt.MouseButton.LeftButton,pos=QPoint(140,13))
        QTest.mouseMove(host,QPoint(350,175))
        button.setFocus()
        focus=grab(button)
        edge_y=0 if isinstance(button,QToolButton) else 1
        assert contrast(focus.pixelColor(140,edge_y),focus.pixelColor(140,13))>=3, ('focus border contrast',button.metaObject().className(),focus.pixelColor(140,edge_y).name(),focus.pixelColor(140,13).name())
        button.setEnabled(False)
        disabled=grab(button)
        assert disabled.pixelColor(140,edge_y)!=disabled.pixelColor(140,13), 'disabled shape disappeared'
        assert disabled.size()==idle.size()==hover.size()==pressed.size()==focus.size()
        button.setEnabled(True)
        button.clearFocus()
    host.close()

if 'material-interactions' in checks:
    host=QWidget()
    host.setFixedSize(320,260)
    host.move(410,180)
    box=QVBoxLayout(host)
    button=QPushButton('',host)
    tool=QToolButton(host)
    line=QLineEdit('',host)
    combo=QComboBox(host)
    combo.addItem('')
    for widget in [button,tool,line,combo]:
        widget.setFixedSize(240,44)
        box.addWidget(widget)
    button.setFocusPolicy(Qt.FocusPolicy.NoFocus)
    tool.setFocusPolicy(Qt.FocusPolicy.NoFocus)
    host.show()
    host.raise_()
    host.activateWindow()
    app.processEvents()
    def grab(widget):
        app.processEvents()
        return widget.grab().toImage()
    def luminance(color):
        def linear(v):
            return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
        return sum(linear(v)*w for v,w in zip((color.redF(),color.greenF(),color.blueF()),(.2126,.7152,.0722)))
    def distance(a,b):
        return sum(abs(x-y) for x,y in zip(a.getRgb()[:3],b.getRgb()[:3]))
    def check_well(widget,im,role):
        center=im.pixelColor(140,22)
        upper=im.pixelColor(140,4)
        lower=im.pixelColor(140,39)
        # Preserve the flat central bed; the opposing lips carry depth.
        assert distance(center,QColor(token('--cw_soft_'+role+'Mid')))<=3, ('material center',role,center.name())
        assert distance(upper,lower)>2, ('flat material well',role,upper.name(),lower.name())
    QTest.mouseMove(host,QPoint(315,255))
    line.clearFocus()
    combo.clearFocus()
    for widget in [button,tool]:
        normal=grab(widget)
        QTest.mouseMove(widget,QPoint(120,22))
        hover=grab(widget)
        assert widget.underMouse()
        assert distance(normal.pixelColor(140,22),hover.pixelColor(140,22))>1, ('hover face not changed',widget.metaObject().className())
        assert distance(hover.pixelColor(120,4),hover.pixelColor(120,39))>2, ('hover face lost relief',widget.metaObject().className())
        QTest.mousePress(widget,Qt.MouseButton.LeftButton,pos=QPoint(120,22))
        pressed=grab(widget)
        check_well(widget,pressed,'press')
        assert luminance(pressed.pixelColor(140,4))<luminance(pressed.pixelColor(140,39)), 'pressed relief direction'
        QTest.mouseRelease(widget,Qt.MouseButton.LeftButton,pos=QPoint(120,22))
        QTest.mouseMove(host,QPoint(315,255))
    for widget in [line,combo]:
        widget.clearFocus()
        QTest.mouseMove(widget,QPoint(120,22))
        check_well(widget,grab(widget),'inputHover')
        QTest.mouseMove(host,QPoint(315,255))
        widget.setFocus()
        check_well(widget,grab(widget),'inputFocus')
        widget.clearFocus()
    host.close()

if 'material-checked' in checks:
    host=QWidget()
    host.setFixedSize(320,180)
    host.move(410,180)
    layout=QVBoxLayout(host)
    for widget in [QPushButton('',host),QToolButton(host)]:
        widget.setText('MMMMM')
        if isinstance(widget,QToolButton):
            widget.setToolButtonStyle(Qt.ToolButtonStyle.ToolButtonTextOnly)
        widget.setCheckable(True)
        widget.setChecked(True)
        widget.setFixedSize(240,44)
        layout.addWidget(widget)
    host.show()
    host.raise_()
    host.activateWindow()
    app.processEvents()
    def sample(widget,role,ink):
        app.processEvents()
        im=widget.grab().toImage()
        c=im.pixelColor(205,22)
        expected=QColor(token('--cw_soft_'+role+'Mid'))
        assert sum(abs(x-y) for x,y in zip(c.getRgb()[:3],expected.getRgb()[:3]))<=3, ('checked material bed',role,c.name(),expected.name())
        assert im.pixelColor(140,4)!=im.pixelColor(140,39), ('checked material relief',role)
        expected_ink=QColor(token('--cw_soft_'+ink))
        def dist(a,b):
            return sum(abs(x-y) for x,y in zip(a.getRgb()[:3],b.getRgb()[:3]))
        pixels=[im.pixelColor(x,y) for x in range(50,190) for y in range(13,32)]
        assert sum(dist(c,expected_ink)<=24 for c in pixels)>=3, ('checked painted ink',role,expected_ink.name(),min(dist(c,expected_ink) for c in pixels))
    push,tool=host.findChildren(QPushButton)[0],host.findChildren(QToolButton)[0]
    QTest.mouseMove(host,QPoint(315,175))
    tool.clearFocus()
    push.clearFocus()
    QTest.mouseMove(push,QPoint(120,22))
    sample(push,'activeHover','activeHoverInk')
    QTest.mouseMove(tool,QPoint(120,22))
    sample(tool,'hover','ink')
    QTest.mouseMove(host,QPoint(315,175))
    tool.setFocus()
    sample(tool,'hover','ink')
    QTest.mousePress(tool,Qt.MouseButton.LeftButton,pos=QPoint(120,22))
    sample(tool,'press','ink')
    QTest.mouseRelease(tool,Qt.MouseButton.LeftButton,pos=QPoint(120,22))
    host.close()

if 'material-rails' in checks:
    def luminance(color):
        def linear(v):
            return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
        return sum(linear(v) * w for v, w in zip(
            (color.redF(), color.greenF(), color.blueF()), (.2126, .7152, .0722)))
    def ratio(a, b):
        a, b = luminance(a), luminance(b)
        return (max(a,b)+.05)/(min(a,b)+.05)
    for orientation in [Qt.Orientation.Horizontal, Qt.Orientation.Vertical]:
        rail = QScrollBar(orientation)
        rail.setRange(0,100)
        rail.setPageStep(25)
        rail.setValue(50)
        rail.setFixedSize(240,10) if orientation == Qt.Orientation.Horizontal else rail.setFixedSize(10,240)
        rail.show()
        rail.setAttribute(Qt.WidgetAttribute.WA_UnderMouse, False)
        app.processEvents()
        option = QStyleOptionSlider()
        rail.initStyleOption(option)
        handle = rail.style().subControlRect(QStyle.ComplexControl.CC_ScrollBar, option,
            QStyle.SubControl.SC_ScrollBarSlider, rail)
        page = rail.style().subControlRect(QStyle.ComplexControl.CC_ScrollBar, option,
            QStyle.SubControl.SC_ScrollBarAddPage, rail)
        img = rail.grab().toImage()
        h, p = img.pixelColor(handle.center()), img.pixelColor(page.center())
        assert ratio(h,p) >= 3, ('painted scrollbar contrast', orientation, h.name(),p.name(),ratio(h,p))
        for pressed in [False,True]:
            state=QStyleOptionSlider()
            rail.initStyleOption(state)
            state.state |= QStyle.StateFlag.State_MouseOver
            if pressed: state.state |= QStyle.StateFlag.State_Sunken
            state.subControls=QStyle.SubControl.SC_All
            state.activeSubControls=QStyle.SubControl.SC_ScrollBarSlider
            image=QImage(rail.size(),QImage.Format.Format_ARGB32)
            image.fill(QColor(token('--bg_base')))
            painter=QPainter(image)
            rail.style().drawComplexControl(QStyle.ComplexControl.CC_ScrollBar,state,painter,rail)
            painter.end()
            center=handle.center()
            offset=QPoint(0,3) if orientation==Qt.Orientation.Horizontal else QPoint(3,0)
            a,b=image.pixelColor(center-offset),image.pixelColor(center+offset)
            assert a.name()!=b.name(), ('interactive scroll handle lost relief',orientation,pressed,a.name(),b.name())
            assert ratio(image.pixelColor(center),p)>=3, ('interactive scrollbar contrast',pressed,image.pixelColor(center).name(),p.name(),a.name(),b.name())
        rail.close()
    slider = QSlider(Qt.Orientation.Horizontal)
    slider.setRange(0,100)
    slider.setFixedSize(350,28)
    slider.setValue(50)
    slider.show()
    slider.clearFocus()
    slider.setAttribute(Qt.WidgetAttribute.WA_UnderMouse,False)
    app.processEvents()
    option=QStyleOptionSlider()
    slider.initStyleOption(option)
    handle=slider.style().subControlRect(QStyle.ComplexControl.CC_Slider,option,QStyle.SubControl.SC_SliderHandle,slider)
    groove=slider.style().subControlRect(QStyle.ComplexControl.CC_Slider,option,QStyle.SubControl.SC_SliderGroove,slider)
    img=slider.grab().toImage()
    y=groove.center().y()
    track=img.pixelColor(groove.left()+3*groove.width()//4,y)
    signal=img.pixelColor(groove.left()+groove.width()//4,y)
    thumb=img.pixelColor(handle.center())
    assert ratio(signal,track)>=3, ('painted signal contrast',signal.name(),track.name(),ratio(signal,track))
    assert ratio(thumb,track)>=3, ('painted thumb contrast',thumb.name(),track.name(),ratio(thumb,track))
    # A filled-side outline is intentionally absent; the central cross-section
    # must now be one continuous face.
    for x in (handle.left()+2,handle.right()-2):
        assert ratio(img.pixelColor(x,handle.center().y()),thumb)<1.15, ('thumb ring present',x)
    assert handle.width()==handle.height()==int(token('--slider_handle_size').removesuffix('px')), ('thumb geometry changed',handle)
    for pressed in [False,True]:
        QTest.mouseMove(slider,handle.center())
        if pressed: QTest.mousePress(slider,Qt.MouseButton.LeftButton,pos=handle.center())
        app.processEvents()
        state=slider.grab().toImage()
        assert ratio(state.pixelColor(handle.left()+2,handle.center().y()),state.pixelColor(handle.center()))<1.15, ('interactive thumb ring',pressed)
        assert ratio(state.pixelColor(handle.center()),track)>=3, ('interactive thumb face',pressed)
        opt=QStyleOptionSlider()
        slider.initStyleOption(opt)
        opt.state |= QStyle.StateFlag.State_MouseOver
        if pressed: opt.state |= QStyle.StateFlag.State_Sunken
        opt.subControls=QStyle.SubControl.SC_All
        opt.activeSubControls=QStyle.SubControl.SC_SliderHandle
        image=QImage(slider.size(),QImage.Format.Format_ARGB32)
        image.fill(QColor(token('--bg_base')))
        painter=QPainter(image)
        slider.style().drawComplexControl(QStyle.ComplexControl.CC_Slider,opt,painter,slider)
        painter.end()
        center=handle.center()
        offset=QPoint(0,max(2,handle.height()//2-2))
        a,b=image.pixelColor(center-offset),image.pixelColor(center+offset)
        assert a.name()!=b.name(), ('interactive slider lost relief',pressed,a.name(),b.name())
        if pressed: QTest.mouseRelease(slider,Qt.MouseButton.LeftButton,pos=handle.center())
    slider.close()

    slider = QSlider(Qt.Orientation.Vertical)
    slider.setRange(0,100)
    slider.setFixedSize(28,350)
    slider.setValue(50)
    slider.show()
    slider.clearFocus()
    slider.setAttribute(Qt.WidgetAttribute.WA_UnderMouse,False)
    app.processEvents()
    option=QStyleOptionSlider()
    slider.initStyleOption(option)
    groove=slider.style().subControlRect(QStyle.ComplexControl.CC_Slider,option,QStyle.SubControl.SC_SliderGroove,slider)
    img=slider.grab().toImage()
    x=groove.center().x()
    upper=img.pixelColor(x,groove.top()+groove.height()//4)
    lower=img.pixelColor(x,groove.top()+3*groove.height()//4)
    assert ratio(upper,lower)>=3, ('vertical slider filled/unfilled',upper.name(),lower.name(),ratio(upper,lower))
    assert ratio(lower,QColor(token('--cw_soft_signalMid')))<1.1, ('vertical slider lower segment must be filled',lower.name())
    handle=slider.style().subControlRect(QStyle.ComplexControl.CC_Slider,option,QStyle.SubControl.SC_SliderHandle,slider)
    assert ratio(img.pixelColor(handle.center().x(),handle.bottom()-2),img.pixelColor(handle.center()))<1.15, ('vertical thumb ring present',lower.name())
    assert handle.width()==handle.height()==int(token('--slider_handle_size').removesuffix('px')), ('vertical thumb geometry',handle)
    slider.close()

if 'rose-pine-controls' in checks:
    host = QWidget()
    host.setObjectName('rosePineControls')
    host.setStyleSheet('QWidget#rosePineControls { background: ' + token('--bg_dock') + '; }')
    host.resize(260, 275)
    layout = QVBoxLayout(host)
    plain = QPushButton('Stream', host)
    icon = QPushButton(host)
    icon.setProperty('class', ['icon-plus'])
    icon.setCheckable(True)
    checkbox = QCheckBox('Checkbox', host)
    radio = QRadioButton('Radio', host)
    for widget in (plain, icon, checkbox, radio):
        widget.setFixedSize(204, 43)
        widget.setFocusPolicy(Qt.FocusPolicy.NoFocus)
        layout.addWidget(widget)
    host.move(425, 190)
    host.show()
    host.raise_()
    host.activateWindow()
    app.processEvents()

    def face(widget):
        im = widget.grab().toImage()
        return im.pixelColor(42, widget.height() // 2).name()

    def move_off():
        QTest.mouseMove(host, QPoint(258, 273))
        app.processEvents()

    move_off()
    assert face(plain) != QColor(token('--bg_dock')).name(), ('idle button merges into dock', face(plain))
    assert face(plain) == QColor(token('--button_bg')).name()
    button_raster = plain.grab().toImage()
    assert QColor(token('--button_border')).name() in {
        button_raster.pixelColor(plain.width() // 2, y).name() for y in range(9)
    }, 'resting button border did not paint'
    plain.setEnabled(False)
    assert face(plain) == QColor(token('--button_bg_disabled')).name()
    icon_idle = face(icon)
    assert icon_idle == QColor(token('--bg_base')).name()
    QTest.mouseMove(icon, QPoint(43, 22))
    app.processEvents()
    assert icon.underMouse()
    icon_hover = face(icon)
    assert icon_hover != icon_idle, ('push icon hover is visually unchanged', icon_idle)
    assert icon_hover == QColor(token('--button_bg_hover')).name(), ('missing push icon hover fill', icon_hover)
    assert center_color(icon) == icon_color('base'), ('hover must preserve the readable glyph', center_color(icon))
    icon.setChecked(True)
    app.processEvents()
    assert face(icon) == QColor(token('--primary_light')).name(), ('checked hover lost accent', face(icon))
    assert center_color(icon) == icon_color('primary_hover')
    icon.setChecked(False)
    icon.setEnabled(False)
    app.processEvents()
    assert face(icon) == QColor(token('--button_bg_disabled')).name(), ('disabled button picked up hover', face(icon))
    move_off()
    outline = QColor(token('--on_panel_outline')).name()
    for widget in (checkbox, radio):
        assert not widget.isChecked()
        im = widget.grab().toImage()
        assert sum(im.pixelColor(x, y).name() == outline for x in range(26) for y in range(im.height())) >= 12, (
            widget.metaObject().className(), 'visible unchecked outline not rendered', outline)
    host.close()

print(json.dumps({'qt': 'passed', 'icon_states': ['normal', 'pressed', 'checked', 'checked-hover', 'checked-tool'],
                  'combo_focus_border': border, 'scroll_page': page_color,
                  'group_frame_top': frame.top()}))
