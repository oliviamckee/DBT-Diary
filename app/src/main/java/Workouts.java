package app.stillwater.diary;

import android.health.connect.*;
import android.health.connect.datatypes.*;
import android.os.OutcomeReceiver;
import java.time.*;
import java.time.format.DateTimeFormatter;
import org.json.*;

/** Kept separate so Android versions before 14 never load Health Connect classes. */
final class Workouts {
    private static final String SOURCE="com.sec.android.app.shealth";
    private final Main page;
    private final int requestId;
    private final Instant start,end;
    private final ZoneId zone=ZoneId.systemDefault();
    private final JSONArray sessions=new JSONArray();

    Workouts(Main page,int requestId,String day,String rollover){
        this.page=page;
        this.requestId=requestId;
        LocalDate date=LocalDate.parse(day);
        LocalTime time=LocalTime.parse(rollover);
        start=date.atTime(time).atZone(zone).toInstant();
        end=date.plusDays(1).atTime(time).atZone(zone).toInstant();
    }
    static boolean available(Main page){
        return page.getSystemService(HealthConnectManager.class)!=null;
    }
    void read(long token){
        if(page.isDestroyed()||page.isFinishing())return;
        try{
            ReadRecordsRequestUsingFilters.Builder<ExerciseSessionRecord> builder=
                new ReadRecordsRequestUsingFilters.Builder<>(ExerciseSessionRecord.class)
                .addDataOrigins(new DataOrigin.Builder().setPackageName(SOURCE).build())
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build());
            if(token!=-1)builder.setPageToken(token);
            page.getSystemService(HealthConnectManager.class).readRecords(builder.build(),page.getMainExecutor(),
                new OutcomeReceiver<ReadRecordsResponse<ExerciseSessionRecord>,HealthConnectException>(){
                    @Override public void onResult(ReadRecordsResponse<ExerciseSessionRecord> response){
                        try{
                            for(ExerciseSessionRecord record:response.getRecords()){
                                if(!SOURCE.equals(record.getMetadata().getDataOrigin().getPackageName()))continue;
                                Instant a=record.getStartTime(), b=record.getEndTime();
                                if(a.isBefore(start)||!a.isBefore(end)||!b.isAfter(a)||b.isAfter(Instant.now()))continue;
                                long seconds=Duration.between(a,b).getSeconds();
                                sessions.put(new JSONObject()
                                    .put("type",record.getExerciseType())
                                    .put("when",DateTimeFormatter.ofPattern("MMM d, h:mm a",java.util.Locale.US).format(a.atZone(zone)))
                                    .put("minutes",Math.max(1,Math.round(seconds/60.0))));
                            }
                            long next=response.getNextPageToken();
                            if(next==-1)page.careResult(requestId,"ok",sessions.toString());
                            else read(next);
                        }catch(JSONException | RuntimeException error){page.careResult(requestId,"error","null");}
                    }
                    @Override public void onError(HealthConnectException error){
                        page.careResult(requestId,"error","null");
                    }
                });
        }catch(RuntimeException unavailable){page.careResult(requestId,"error","null");}
    }
}
