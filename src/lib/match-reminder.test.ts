import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {startMatchReminder} from "./desktop-notifications";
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
});
