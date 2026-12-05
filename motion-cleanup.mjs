const FOOT = [27, 28, 29, 30, 31, 32];
const median = values => [...values].sort((a,b) => a-b)[Math.floor(values.length/2)];
const mix = (a,b,t) => a.map((v,k) => v+(b[k]-v)*t);
const distance = (a,b) => Math.hypot(...a.map((v,k) => v-b[k]));

function fill(samples) {
  const first = samples.findIndex(Boolean);
  if (first < 0) return null;
  const result = samples.slice();
  result.fill(samples[first],0,first);
  let previous = first;
  for (let next=first+1;next<samples.length;next++) {
    if (!samples[next]) continue;
    for (let i=previous+1;i<next;i++) {
      result[i] = mix(samples[previous],samples[next],(i-previous)/(next-previous));
    }
    previous=next;
  }
  result.fill(samples[previous],previous+1);
  return result;
}

function smooth(samples, radius, maxDistance) {
  return samples.map((value,i) => {
    const total = value.map(() => 0);
    let sum = 0;
    for(let j=Math.max(0,i-radius);j<=Math.min(samples.length-1,i+radius);j++) {
      if(distance(value,samples[j])>maxDistance) continue;
      const weight = radius+1-Math.abs(i-j);
      for(let k=0;k<total.length;k++) total[k]+=samples[j][k]*weight;
      sum+=weight;
    }
    return total.map(v=>v/sum);
  });
}

export function cleanTrack(raw, fps) {
  let repaired=0, spikes=0;
  const radius=Math.max(1,Math.round(fps*.075));
  const joints=Array.from({length:33},(_,j)=>{
    const points=raw.map(f=>{
      const w=f?.world?.[j],q=f?.image?.[j];
      return w && q && (q.visibility??1)>=.45 && [w.x,w.y,w.z].every(Number.isFinite)
        ? [w.x,-w.y,-w.z] : null;
    });
    const filtered=points.map((p,i)=>{
      const a=points[i-1],b=points[i+1];
      if(p&&a&&b&&distance(a,b)<.09&&distance(p,mix(a,b,.5))>.15) {
        spikes++;
        return null;
      }
      return p;
    });
    repaired+=filtered.filter(p=>!p).length;
    const fallback=raw.map(f=>{const p=f?.world?.[j];return p?[p.x,-p.y,-p.z]:null});
    const filled=fill(filtered)||fill(fallback);
    return filled?smooth(filled,radius,.16):null;
  });
  if(joints.some(j=>!j)) return null;
  const floor=raw.map((_,i)=>Math.min(...FOOT.map(j=>joints[j][i][1])));
  const frames=raw.map((_,i)=>{
    const offset=median(floor.slice(Math.max(0,i-radius),i+radius+1));
    return joints.flatMap(j=>[j[i][0],j[i][1]-offset,j[i][2]]);
  });
  return {frames,repaired,spikes};
}

export function cleanPositions(raw, fps) {
  const filled=fill(raw.map(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?[p.x,p.z]:null));
  return filled ? smooth(filled,Math.max(1,Math.round(fps*.15)),Infinity).map(([x,z])=>({x,z})) : [];
}

// Anchor low, slow feet against the stage while allowing steps and kicks.
export function stabilizeFeet(frames, positions, raw, fps) {
  let plantedFrames = 0;
  const minRun = Math.max(3, Math.round(fps * .12));
  for (const [ankle, heel, toe, knee] of [[27,29,31,25],[28,30,32,26]]) {
    const offsets = frames.map((f,i) => [f[heel*3]+positions[i].x, f[heel*3+2]+positions[i].z]);
    const contact = frames.map((f,i) => {
      const first = Math.max(0,i-2), last = Math.min(frames.length-1,i+2);
      const visibility = raw[i]?.image?.[ankle]?.visibility ?? 0;
      const footHeight = Math.max(f[heel*3+1],f[toe*3+1]);
      return visibility >= .55 && footHeight < .085 && distance(offsets[first], offsets[last]) < .043;
    });
    let start = 0;
    while(start < contact.length) {
      if(!contact[start]) { start++; continue; }
      let end = start+1;
      while(contact[end] && distance(offsets[end],offsets[start]) < .095) end++;
      if(end-start >= minRun) {
        const run=offsets.slice(start,end);
        const anchor=[median(run.map(p=>p[0])),median(run.map(p=>p[1]))];
        for(let i=start;i<end;i++) {
          const weight=Math.min(1,(i-start+1)/3,(end-i)/3);
          const f=frames[i];
          const dx=(anchor[0]-offsets[i][0])*weight;
          const dz=(anchor[1]-offsets[i][1])*weight;
          const dy=-Math.min(f[heel*3+1],f[toe*3+1])*weight;
          for(const j of [ankle,heel,toe,knee]) {
            const amount=j===knee?.30:1;
            f[j*3]+=dx*amount;
            f[j*3+1]+=dy*amount;
            f[j*3+2]+=dz*amount;
          }
          plantedFrames++;
        }
      }
      start=end;
    }
  }
  return plantedFrames;
}

function motionRanges(flags, fps) {
  const ranges=[];
  for(let i=0;i<flags.length;) {
    if(!flags[i]) {i++;continue;}
    const start=i;
    while(flags[i])i++;
    if(i-start>=Math.ceil(.17*fps))ranges.push([+(start/fps).toFixed(1),+(i/fps).toFixed(1)]);
  }
  return ranges.slice(0,6);
}

export function describeTrack(frames, raw, fps) {
  const hips=frames.map(f=>(f[23*3+1]+f[24*3+1])/2);
  const height=median(hips);
  const facing=frames.map(f=>Math.atan2(f[11*3+2]-f[12*3+2],f[11*3]-f[12*3]));
  const turn=facing.map((a,i)=>{
    const b=facing[Math.max(0,i-Math.round(.25*fps))], delta=a-b;
    return Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))>.29;
  });
  const events=[
    ['Arms raised',motionRanges(frames.map(f=>f[15*3+1]>f[11*3+1]-.06||f[16*3+1]>f[12*3+1]-.06),fps)],
    ['Lowered stance',motionRanges(hips.map(h=>h<height-.14),fps)],
    ['Body turn',motionRanges(turn,fps)],
    ['Tracking gap',motionRanges(raw.map(f=>!f?.world),fps)]
  ];
  return events.flatMap(([label,ranges])=>ranges.map(([start,end])=>({label,start,end}))).sort((a,b)=>a.start-b.start);
}
