import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {startMatchReminder,primeMatchAudio} from "./desktop-notifications";
const play=vi.fn(()=>Promise.resolve());
const pause=vi.fn();
beforeEach(()=>{vi.useFakeTimers();vi.stubGlobal("Audio",class {volume=0;currentTime=0;play=play;pause=pause;});play.mockClear();pause.mockClear();});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
describe("match found reminders",()=>{
  it("plays immediately and every two seconds, stops by ten seconds",()=>{
    startMatchReminder();expect(play).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(8000);expect(play).toHaveBeenCalledTimes(5);
    vi.advanceTimersByTime(12000);expect(play).toHaveBeenCalledTimes(5);expect(pause).toHaveBeenCalled();expect(vi.getTimerCount()).toBe(0);
  });
  it("stops immediately when accepted or the modal is removed",()=>{
    const stop=startMatchReminder();vi.advanceTimersByTime(2000);stop();
    const count=play.mock.calls.length;vi.advanceTimersByTime(20000);
    expect(play).toHaveBeenCalledTimes(count);expect(pause).toHaveBeenCalled();expect(vi.getTimerCount()).toBe(0);
  });
  it("never plays beyond the remaining ready-check deadline",()=>{
    startMatchReminder(3000);vi.advanceTimersByTime(10000);expect(play).toHaveBeenCalledTimes(2);expect(vi.getTimerCount()).toBe(0);
    startMatchReminder(-1);expect(play).toHaveBeenCalledTimes(2);
  });
  it("schedules all five chimes on the audio clock without background timers",()=>{
    const nodes:{start:ReturnType<typeof vi.fn>;stop:ReturnType<typeof vi.fn>}[]=[];
    vi.stubGlobal("AudioContext",class {
      state="running";currentTime=100;destination={};resume=()=>Promise.resolve();
      createOscillator(){const node={type:"",frequency:{value:0},connect:vi.fn(),disconnect:vi.fn(),onended:null,start:vi.fn(),stop:vi.fn()};nodes.push(node);return node;}
      createGain(){return {gain:{setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()},connect:vi.fn(),disconnect:vi.fn()};}
    });
    primeMatchAudio();const stop=startMatchReminder();
    expect(nodes).toHaveLength(10);
    expect(nodes.filter((_,i)=>i%2===0).map(n=>n.start.mock.calls[0][0])).toEqual([100,102,104,106,108]);
    expect(vi.getTimerCount()).toBe(0);
    stop();expect(nodes.every(n=>n.stop.mock.calls.length===2)).toBe(true);
  });
});
