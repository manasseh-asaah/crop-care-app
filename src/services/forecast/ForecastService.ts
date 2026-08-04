// Weather-driven disease risk. Evaluates RISK_RULES against the current
// environment context and caches the result so the alerts screen still has
// something to show offline.

import type { EnvironmentContext } from '../../core/types';
import { getDb } from '../../lib/db';
import type { WeatherService } from '../weather/WeatherService';
import { RISK_RULES, type RiskThreshold } from './riskRules';

const VALID_DAYS = 7;

export interface RiskAlert {
  id: string;
  crop: string;
  disease: string;
  riskLevel: 'low' | 'medium' | 'high';
  // i18n key under `alerts.rules.*`, resolved at render time so a language
  // switch does not require regenerating the cache.
  messageKey: string;
  validFrom: Date;
  validTo: Date;
}

interface RiskRow {
  id: string;
  crop: string;
  disease: string;
  riskLevel: RiskAlert['riskLevel'];
  messageKey: string;
  validFrom: string;
  validTo: string;
}

export class ForecastService {
  constructor(private weatherService: WeatherService) {}

  // `context` lets a caller that already has a weather reading pass it in
  // rather than paying for a second fetch.
  async generateAlerts(
    location: { latitude: number; longitude: number },
    context?: EnvironmentContext,
  ): Promise<RiskAlert[]> {
    try {
      const weather =
        context ?? (await this.weatherService.getContext(location.latitude, location.longitude));
      const now = new Date();
      const validTo = new Date(now.getTime() + VALID_DAYS * 24 * 60 * 60 * 1000);

      const alerts = RISK_RULES.filter((rule) => this.ruleMatches(rule, weather)).map((rule) => ({
        // Stable id so re-generating replaces the row instead of piling up.
        id: `${rule.crop}-${rule.disease}`,
        crop: rule.crop,
        disease: rule.disease,
        riskLevel: rule.riskLevel,
        messageKey: `${rule.crop}_${rule.disease}`,
        validFrom: now,
        validTo,
      }));

      await this.cacheAlerts(alerts);
      return alerts;
    } catch (error) {
      console.error('forecast: generate failed', error);
      // Offline or the weather call failed — fall back to the last good run.
      return this.getCachedAlerts();
    }
  }

  // A rule fires only when every condition it declares is satisfied. A missing
  // reading fails the check rather than silently passing it.
  private ruleMatches(rule: RiskThreshold, weather: EnvironmentContext): boolean {
    const { humidityMin, humidityMax, tempMin, tempMax, season } = rule.conditions;
    const { humidity, temperatureC } = weather;

    if (humidityMin !== undefined && (humidity === undefined || humidity < humidityMin)) return false;
    if (humidityMax !== undefined && (humidity === undefined || humidity > humidityMax)) return false;
    if (tempMin !== undefined && (temperatureC === undefined || temperatureC < tempMin)) return false;
    if (tempMax !== undefined && (temperatureC === undefined || temperatureC > tempMax)) return false;
    if (season !== undefined && weather.season !== season) return false;

    return true;
  }

  private async cacheAlerts(alerts: RiskAlert[]): Promise<void> {
    try {
      const db = await getDb();
      await db.runAsync(`DELETE FROM risk_snapshots WHERE valid_to < ?`, new Date().toISOString());

      for (const a of alerts) {
        await db.runAsync(
          `INSERT OR REPLACE INTO risk_snapshots
             (id, crop, disease, level, alert, valid_from, valid_to, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          a.id,
          a.crop,
          a.disease,
          a.riskLevel,
          a.messageKey,
          a.validFrom.toISOString(),
          a.validTo.toISOString(),
          new Date().toISOString(),
        );
      }
    } catch (error) {
      console.error('forecast: cache write failed', error);
    }
  }

  private async getCachedAlerts(): Promise<RiskAlert[]> {
    try {
      const db = await getDb();
      const rows = await db.getAllAsync<RiskRow>(
        `SELECT id, crop, disease, level AS riskLevel, alert AS messageKey,
                valid_from AS validFrom, valid_to AS validTo
           FROM risk_snapshots
          WHERE valid_to > ?
          ORDER BY CASE level WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, crop ASC`,
        new Date().toISOString(),
      );

      return rows.map((r) => ({
        id: r.id,
        crop: r.crop,
        disease: r.disease,
        riskLevel: r.riskLevel,
        messageKey: r.messageKey,
        validFrom: new Date(r.validFrom),
        validTo: new Date(r.validTo),
      }));
    } catch (error) {
      console.error('forecast: cache read failed', error);
      return [];
    }
  }

  // Cached-only read, for when there is no location fix yet.
  async getAlerts(): Promise<RiskAlert[]> {
    return this.getCachedAlerts();
  }
}
