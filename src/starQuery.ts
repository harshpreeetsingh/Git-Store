export function starURL(repos:string[]){
 const query = "SELECT repo_name,toDate(created_at) AS day,count() FROM github_events WHERE event_type='WatchEvent' AND created_at>=today()-45 AND created_at<today() AND repo_name IN ("+repos.map(r=>"'"+r+"'").join(',')+") GROUP BY repo_name,day ORDER BY day DESC"
 return 'https://play.clickhouse.com/?user=play&query='+encodeURIComponent(query)
}
