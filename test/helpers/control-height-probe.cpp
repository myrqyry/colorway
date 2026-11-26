#include <obs-module.h>
#include <obs-frontend-api.h>
#include <QApplication>
#include <QMainWindow>
#include <QDialog>
#include <QPushButton>
#include <QToolButton>
#include <QComboBox>
#include <QLineEdit>
#include <QSpinBox>
#include <QDoubleSpinBox>
#include <QDateTimeEdit>
#include <QFormLayout>
#include <QTimer>
#include <QAction>
#include <QButtonGroup>
#include <QAbstractButton>
#include <QSettings>
#include <QPointer>
#include <QListWidget>
#include <QDockWidget>
OBS_DECLARE_MODULE()
static QMainWindow *mainWindow;
static void check(const char *name,bool ok){blog(ok?LOG_INFO:LOG_ERROR,"HEIGHTCHECK %s=%d",name,ok);}
static bool usable(QWidget *w){
 if(!w)return false;
 const int floor=qMax(24,w->fontMetrics().height()+6);
 blog(LOG_INFO,"HEIGHTDETAIL %s %s min=%d actual=%d required=%d",w->metaObject()->className(),qPrintable(w->objectName()),w->minimumHeight(),w->height(),floor);
 return w->minimumHeight()>=floor&&(!w->isVisible()||w->height()>=floor);
}
static void start(){
 mainWindow=static_cast<QMainWindow*>(obs_frontend_get_main_window());
 bool ok=true;
 for(auto *id:{"streamButton","recordButton","modeSwitch","virtualCamButton"})ok=usable(mainWindow->findChild<QPushButton*>(id))&&ok;
 check("native_controls",ok);
 check("native_transitions",usable(mainWindow->findChild<QComboBox*>("transitions")));
 auto *d=new QDialog(mainWindow);
 auto *form=new QFormLayout(d);
 auto *tool=new QToolButton(d);tool->setText("Edit");
 QList<QWidget*> fields{new QPushButton("Apply",d),tool,new QComboBox(d),new QLineEdit("Name",d),new QSpinBox(d),new QDoubleSpinBox(d),new QDateTimeEdit(d)};
 for(auto *w:fields)form->addRow("Test",w);
 d->resize(400,100);d->show();QApplication::processEvents();
 ok=true;for(auto *w:fields)ok=usable(w)&&ok;
 check("ordinary_form",ok);
 delete d;
 auto *settings=mainWindow->findChild<QAction*>("action_Settings");
 if(!settings){check("settings",false);mainWindow->close();return;}
 QTimer::singleShot(900,qApp,[]{
    QDialog *dialog=nullptr;
    for(auto *w:QApplication::topLevelWidgets())if(w->inherits("OBSBasicSettings")&&w->isVisible())dialog=qobject_cast<QDialog*>(w);
    if(!dialog){check("settings",false);mainWindow->close();return;}
    auto *group=dialog->findChild<QButtonGroup*>("appearanceDensityButtonGroup");
    QSettings config(qEnvironmentVariable("XDG_CONFIG_HOME")+"/obs-studio/user.ini",QSettings::IniFormat);
    const int expected=config.value("Appearance/Density").toInt();
    blog(LOG_INFO,"HEIGHTDETAIL density id=%d label=%s",group?group->checkedId():0,group&&group->checkedButton()?qPrintable(group->checkedButton()->text()):"missing");
    check("density_selection",group&&group->checkedId()==expected);
    int count=0;bool result=true;
    // Only visible, ordinary interactive fields; tiny preview overlay
    // and intentionally fixed-size icon glyphs are not Settings inputs.
    for(auto *w:dialog->findChildren<QWidget*>()){
        if(!w->isVisible())continue;
        if(qobject_cast<QComboBox*>(w)||qobject_cast<QAbstractSpinBox*>(w)||
           (qobject_cast<QLineEdit*>(w)&&!qobject_cast<QAbstractSpinBox*>(w->parentWidget()))){
            result=usable(w)&&result;++count;
        }
    }
    blog(LOG_INFO,"HEIGHTDETAIL settings fields=%d",count);
    check("settings",count>0&&result);
    dialog->reject();
    QTimer::singleShot(200,qApp,[]{mainWindow->close();});
 });
 settings->trigger();
}
static void event(enum obs_frontend_event e,void*){if(e==OBS_FRONTEND_EVENT_FINISHED_LOADING)QTimer::singleShot(1300,qApp,start);}
bool obs_module_load(){obs_frontend_add_event_callback(event,nullptr);return true;}
void obs_module_unload(){obs_frontend_remove_event_callback(event,nullptr);}
