#include <obs-module.h>
#include <obs-frontend-api.h>
#include <QApplication>
#include <QMainWindow>
#include <QDialog>
#include <QPushButton>
#include <QComboBox>
#include <QStackedWidget>
#include <QTimer>
#include <QAction>
#include <QCursor>
#include <QImage>
#include <QColor>
#include <QButtonGroup>
#include <QSettings>
OBS_DECLARE_MODULE()
static QMainWindow *mainWindow;
static void check(const char *name,bool ok){blog(ok?LOG_INFO:LOG_ERROR,"APPEARCHECK %s=%d",name,ok);}
static void capture(){
    QDialog *dialog=nullptr;
    for(auto *w:QApplication::topLevelWidgets())if(w->inherits("OBSBasicSettings")&&w->isVisible())dialog=qobject_cast<QDialog*>(w);
    if(!dialog){check("settings",false);mainWindow->close();return;}
    auto *pages=dialog->findChild<QStackedWidget*>("settingsPages");
    auto *page=dialog->findChild<QWidget*>("appearancePage");
    if(!pages||!page){check("settings",false);dialog->reject();mainWindow->close();return;}
    pages->setCurrentWidget(page);
    QCursor::setPos(0,0);
    QTimer::singleShot(300,dialog,[dialog,page]{
        const auto root=qEnvironmentVariable("APPEAR_ROOT");
        page->grab().save(root+"/appearance.png");
        const auto *group=dialog->findChild<QButtonGroup*>("appearanceDensityButtonGroup");
        QSettings config(qEnvironmentVariable("XDG_CONFIG_HOME")+"/obs-studio/user.ini",QSettings::IniFormat);
        check("density_selection",group&&group->checkedId()==config.value("Appearance/Density").toInt());
        bool combos=true,buttons=true,relief=true;
        for(auto *name:{"theme","themeVariant"}){
            auto *w=page->findChild<QComboBox*>(name);
            if(!w||!w->isVisible()){combos=false;continue;}
            auto im=w->grab().toImage();
            im.save(root+"/"+name+".png");
            const int x=im.width()*3/4;
            auto top=im.pixelColor(x,5),mid=im.pixelColor(x,im.height()/2);
            blog(LOG_INFO,"APPEARDETAIL %s size=%dx%d top=%s mid=%s",name,im.width(),im.height(),qPrintable(top.name()),qPrintable(mid.name()));
            combos &= top.lightnessF()>=mid.lightnessF()-.035;
            // Upper face should have visible relief, not a flat neutral band.
            const auto lower=im.pixelColor(x,im.height()-6);
            relief &= top.lightnessF()-lower.lightnessF()>=.012;
        }
        for(int i=1;i<=4;++i){
            auto name=QString("appearanceDensity%1").arg(i);
            auto *w=page->findChild<QPushButton*>(name);
            if(!w||!w->isVisible()){buttons=false;continue;}
            auto im=w->grab().toImage();
            im.save(root+"/"+name+".png");
            blog(LOG_INFO,"APPEARDETAIL %s size=%dx%d",qPrintable(name),im.width(),im.height());
            // The independent rounded endcaps should leave the upper outer
            // corner transparent/background-colored well into each end.
            auto bg=im.pixelColor(0,0);
            auto edge=im.pixelColor(5,2);
            auto difference=[](QColor a,QColor b){return qAbs(a.red()-b.red())+qAbs(a.green()-b.green())+qAbs(a.blue()-b.blue());};
            const auto delta=qMax(difference(bg,edge),difference(im.pixelColor(im.width()-1,0),im.pixelColor(im.width()-6,2)));
            blog(LOG_INFO,"APPEARDETAIL corner %s %s %s delta=%d",qPrintable(name),qPrintable(bg.name()),qPrintable(edge.name()),delta);
            buttons &= delta<20;
        }
        check("closed_combo_no_dark_band",combos);
        check("density_endcaps",buttons);
        check("combo_visible_relief",relief);
        dialog->reject();QTimer::singleShot(200,qApp,[]{mainWindow->close();});
    });
}
static void start(){
    mainWindow=static_cast<QMainWindow*>(obs_frontend_get_main_window());
    auto *settings=mainWindow->findChild<QAction*>("action_Settings");
    if(!settings){check("settings",false);mainWindow->close();return;}
    QTimer::singleShot(900,qApp,capture);settings->trigger();
}
static void event(enum obs_frontend_event e,void*){if(e==OBS_FRONTEND_EVENT_FINISHED_LOADING)QTimer::singleShot(1300,qApp,start);}
bool obs_module_load(){obs_frontend_add_event_callback(event,nullptr);return true;}
void obs_module_unload(){obs_frontend_remove_event_callback(event,nullptr);}
