import {describe,it,expect} from 'vitest';
import {germanWheelMessage,germanDecisionLabel} from '../src/lib/german-copy';
import {historyAsCsv} from '../src/lib/export';
describe('German wheel localization',()=>{
  it('translates only the stable yes/no result labels',()=>{
    expect(['Yes','No','Maybe'].map(germanDecisionLabel)).toEqual(['Ja','Nein','Vielleicht']);
    expect(germanDecisionLabel('Anna')).toBe('Anna');
  });
  it('localizes validation and keeps private error payloads out of generic messages',()=>{
    expect(germanWheelMessage('Add 1–100 wheel entries.',true)).toContain('Einträge');
    expect(germanWheelMessage('unknown sensitive input',true)).not.toContain('sensitive');
  });
  it('preserves the English CSV contract and localized CSV formula safety',()=>{
    expect(historyAsCsv(['Yes'])).toContain('Draw,Result');
    const csv=historyAsCsv(['Ja','=1+1'],'de');
    expect(csv).toContain('Ziehung,Ergebnis');
    expect(csv).toContain('"\'=1+1"');
  });
});
