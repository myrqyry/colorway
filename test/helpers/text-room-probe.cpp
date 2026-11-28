#include <obs-module.h>
#include <obs-frontend-api.h>
#include <QApplication>
#include <QMainWindow>
#include <QTabBar>
#include <QPushButton>
#include <QToolButton>
#include <QStyleOptionTab>
#include <QStyleOptionButton>
#include <QStyle>
#include <QTimer>
#include <QVBoxLayout>
OBS_DECLARE_MODULE()
class Tabs:public QTabBar {
public:
 using QTabBar::QTabBar;
 QString display(int i)const{QStyleOptionTab opt;initStyleOption(&opt,i);return opt.text;}
 bool full()const{for(int i=0;i<count();++i)if(display(i)!=tabText(i))return false;return true;}
};
class Button:public QPushButton{
public:
 using QPushButton::QPushButton;
 QRect content()const{QStyleOptionButton opt;initStyleOption(&opt);return style()->subElementRect(QStyle::SE_PushButtonContents,&opt,this);}
};
static void check(const char *id,bool pass){blog(pass?LOG_INFO:LOG_ERROR,"TEXTCHECK %s=%d",id,pass);}
static void probe(){
 auto *main=static_cast<QMainWindow*>(obs_frontend_get_main_window());
 auto *host=new QWidget(main,Qt::Window);host->setObjectName("textRoomProbe");
 auto *layout=new QVBoxLayout(host);
 auto *tabs=new Tabs(host);tabs->setExpanding(false);tabs->setUsesScrollButtons(false);tabs->setElideMode(Qt::ElideMiddle);
 for(auto label:{"Monitoring","Properties","FX"})tabs->addTab(label);
 layout->addWidget(tabs);
 auto *context=new QWidget(host);context->setObjectName("contextContainer");auto *row=new QHBoxLayout(context);
 auto *filters=new Button("Filters",context);filters->setObjectName("sourceFiltersButton");
 filters->setIcon(main->style()->standardIcon(QStyle::SP_FileDialogDetailedView));filters->setIconSize({16,16});
 row->addWidget(filters,0,Qt::AlignLeft);layout->addWidget(context);
 auto *apply=new Button("Apply changes",host);layout->addWidget(apply,0,Qt::AlignLeft);
 host->resize(380,180);host->show();host->ensurePolished();qApp->processEvents();
 int text=filters->fontMetrics().horizontalAdvance(filters->text());
 filters->setFixedWidth(text+40);
 int ordinary=apply->fontMetrics().horizontalAdvance(apply->text());apply->setFixedWidth(ordinary+24);
 qApp->processEvents();
 check("full_tabs",tabs->full());
 check("context_button",filters->content().width()>=text+20);
 check("ordinary_button",apply->content().width()>=ordinary);
 for(int i=0;i<tabs->count();++i)blog(LOG_INFO,"TEXTDETAIL %s => %s rect=%d",qPrintable(tabs->tabText(i)),qPrintable(tabs->display(i)),tabs->tabRect(i).width());
 blog(LOG_INFO,"TEXTDETAIL filters content=%d need=%d ordinary content=%d need=%d",filters->content().width(),text+20,apply->content().width(),ordinary);
 host->grab().save(qEnvironmentVariable("PRESET_ROOT")+"/text-room.png");
 tabs->setCurrentIndex(1);qApp->processEvents();check("selection",tabs->full());
 tabs->setFixedWidth(100);qApp->processEvents();check("narrow",!tabs->full());
 tabs->setFixedWidth(350);qApp->processEvents();check("restore",tabs->full());
 host->deleteLater();QTimer::singleShot(100,qApp,[main]{main->close();});
}
static void event(enum obs_frontend_event e,void*){if(e==OBS_FRONTEND_EVENT_FINISHED_LOADING)QTimer::singleShot(3000,qApp,probe);}
bool obs_module_load(){obs_frontend_add_event_callback(event,nullptr);return true;}
void obs_module_unload(){obs_frontend_remove_event_callback(event,nullptr);}
