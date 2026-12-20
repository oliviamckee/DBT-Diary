package app.stillwater.diary;

import android.app.Activity;
import android.os.Bundle;
import android.widget.*;

public final class HealthPrivacy extends Activity {
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        setTitle("DBT Diary · Exercise privacy");
        ScrollView scroll=new ScrollView(this);
        TextView text=new TextView(this);
        int gap=Math.round(20*getResources().getDisplayMetrics().density);
        text.setPadding(gap,gap,gap,gap);
        text.setTextSize(16);
        text.setText("DBT Diary reads Samsung Health exercise sessions through Health Connect when you request them in Daily care. It uses the start and end times and workout type to show choices for your card. It does not request routes, write health records or read in the background.\n\n"+
            "Only workouts you add become diary text. They stay in app storage, including saved versions, until removed along with the associated card or app data. A backup includes them. A report includes movement notes only when you select them. Saved copies remain under your control. DBT Diary uses internet access for optional GitHub updates. Update checks and downloads never include exercise or diary data.\n\n"+
            "Revoke Exercise access under Health Connect → App permissions → DBT Diary. This stops future reads and leaves your saved entries in place.");
        scroll.addView(text);
        setContentView(scroll);
    }
}
