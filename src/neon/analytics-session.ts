export type AnalyticsEvent = { name: string; parameters: Record<string, string | number> };
export class AnalyticsSession {
  private level: number | undefined;
  constructor(private readonly send: (event: AnalyticsEvent) => void) {}
  start(level: number): void {
    if (this.level !== undefined || !Number.isInteger(level) || level < 1 || level > 150) return;
    this.level = level;
    this.emit({name:'level_start', parameters:this.stage(level)});
  }
  end(success: boolean, seconds: number, deaths: number, reason: string): void {
    if (this.level === undefined) return;
    const level = this.level;
    this.level = undefined;
    this.emit({name:'level_end',parameters:{...this.stage(level),success:success?1:0,
      duration_seconds:Number.isFinite(seconds)?Math.max(0,Math.round(seconds*100)/100):0,
      deaths:Number.isFinite(deaths)?Math.max(0,Math.floor(deaths)):0,
      end_reason:['complete','spike','saw','fake','fall','void','laser','crush','retry','exit'].includes(reason)?reason:'other'}});
  }
  private stage(level: number) {return {level_name:`stage_${String(level).padStart(3,'0')}`,level};}
  private emit(event: AnalyticsEvent): void {try {this.send(event);} catch {/* Measurement never blocks play. */}}
}
