package app.stillwater.diary;
import android.app.*;
import android.content.*;
import java.util.Calendar;

public final class Reminder extends BroadcastReceiver {
    static final String ACTION="app.stillwater.diary.PREP";
    static String days(Context c){
        return c.getSharedPreferences("local",0).getString("days","");
    }
    static void configure(Context c,String days){
        c.getSharedPreferences("local",0).edit().putString("days",days).apply();
        schedule(c);
    }
    static void schedule(Context c){
        AlarmManager alarm=c.getSystemService(AlarmManager.class);
        PendingIntent pi=PendingIntent.getBroadcast(c,3,new Intent(c,Reminder.class).setAction(ACTION),PendingIntent.FLAG_IMMUTABLE);
        alarm.cancel(pi);
        String plan=days(c);
        if(plan.isEmpty()){
            c.getSystemService(NotificationManager.class).cancel(3);
            return;
        }
        Calendar next=Calendar.getInstance();
        next.set(Calendar.HOUR_OF_DAY,18);
        next.set(Calendar.MINUTE,0);
        next.set(Calendar.SECOND,0);
        next.set(Calendar.MILLISECOND,0);
        for(int i=0;i<=7;i++,next.add(Calendar.DATE,1)){
            int tomorrow=next.get(Calendar.DAY_OF_WEEK)%7;
            if(next.getTimeInMillis()>System.currentTimeMillis()&&plan.contains(String.valueOf(tomorrow))){
                alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),pi);
                break;
            }
        }
    }
    public void onReceive(Context c,Intent intent){
        if(Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) UpdateInstaller.clearCache(c);
        schedule(c);
        if(!ACTION.equals(intent.getAction())||days(c).isEmpty())return;
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        if(!nm.areNotificationsEnabled())return;
        nm.createNotificationChannel(new NotificationChannel("prep","Session prep",NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open=PendingIntent.getActivity(c,3,new Intent(c,Main.class).setAction(ACTION),PendingIntent.FLAG_IMMUTABLE);
        nm.notify(3,new Notification.Builder(c,"prep").setSmallIcon(R.drawable.reminder)
            .setContentTitle("A quick reminder").setContentText("Take a moment to prepare for tomorrow.")
            .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).setContentIntent(open).build());
    }
}
