// Fictional data only; never use this for editorial assignment.
export function demoSnapshot(){
 const d=new Date(Date.now()-86400000).toISOString().slice(0,10);
 const list=[
 ["Contoh Reviewer A","Computer Vision; Image Processing; Deep Learning",0],
 ["Contoh Reviewer B","Computer Vision; Image Segmentation; Deep Learning",1],
 ["Contoh Reviewer C","Computer Vision; Image Classification",3],
 ["Contoh Reviewer D","Natural Language Processing; Text Mining; Sentiment Analysis",0],
 ["Contoh Reviewer E","Internet of Things; Embedded Systems; Sensor Networks",1],
 ["Contoh Reviewer F","Software Engineering; Software Testing",0],
 ["Contoh Reviewer G","Machine Learning; Data Mining; Artificial Intelligence",1],
 ["Contoh Reviewer H","Cybersecurity; Network Security",0],
 ["Contoh Reviewer I","Geospatial; Spatial Analysis; GIS",0],
 ["Contoh Reviewer J","IT Governance; Enterprise Architecture",1]];
 let id=0;const assignments=[],roster=list.map(([name,expertise,n],i)=>{const username="demo_"+i;for(let j=0;j<n+1;j++){const done=j===n;const a={submission:String(++id),round:"1",stage:"Review",username,assigned:d,notified:d,confirmed:d,completed:done?d:"",responseDue:"",reviewDue:"",declined:false,cancelled:false,status:done?"completed":"accepted"};a.key=JSON.stringify([a.submission,a.round,a.stage,a.username]);assignments.push(a);}return {name,expertise,affiliation:"Institusi fiktif",country:"",usernames:[username],verified:true,mappingStatus:"Demo"};});
 return {schema:1,mode:"demo",exportedAt:new Date().toISOString(),roster,assignments};
}
