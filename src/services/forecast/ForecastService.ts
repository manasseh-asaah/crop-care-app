import { openDatabaseAsync } from 'expo-sqlite';
import type { WeatherService } from '../weather/WeatherService';
import { RISK_RULES } from './riskRules';

export interface RiskAlert {
  id: string;
  crop: string;
  disease: string;
  riskLevel: 'low' | 'medium' | 'high';
  alert: string;
  validFrom: Date;
  validTo: Date;
}

interface RecentScan {
  crop: string;
  disease: string;
  date: Date;
}

export class ForecastService {
  constructor(private weatherService: WeatherService) {}

  async generateAlerts(
    location: { latitude: number; longitude: number },
    recentScans: RecentScan[]
  ): Promise<RiskAlert[]> {
    try {
      const weather = await this.weatherService.getWeather(location.latitude, location.longitude);
      const season = this.getSeason(location.latitude);

      const alerts = RISK_RULES
        .filter(rule => this.ruleMatches(rule, weather, season))
        .map(rule => ({
          id: `${rule.crop}-${rule.disease}-${Date.now()}`,
          crop: rule.crop,
          disease: rule.disease,
          riskLevel: rule.riskLevel,
          alert: rule.alert,
          validFrom: new Date(),
          validTo: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        }));

      // Cache alerts for offline
      await this.cacheAlerts(alerts);

      return alerts;
    } catch (error) {
      console.error('Error generating alerts:', error);
      // Return cached alerts if generation fails
      return this.getCachedAlerts();
    }
  }

  private ruleMatches(rule: typeof RISK_RULES[0], weather: any, season: string): boolean {
    if (rule.conditions.humidityMin !== undefined) {
      if (!weather.humidity || weather.humidity < rule.conditions.humidityMin) {
        return false;
      }
    }

    if (rule.conditions.humidityMax !== undefined) {
      if (!weather.humidity || weather.humidity > rule.conditions.humidityMax) {
        return false;
      }
    }

    if (rule.conditions.tempMin !== undefined) {
      if (weather.temperature < rule.conditions.tempMin) {
        return false;
      }
    }

    if (rule.conditions.tempMax !== undefined) {
      if (weather.temperature > rule.conditions.tempMax) {
        return false;
      }
    }

    if (rule.conditions.season && rule.conditions.season !== season) {
      return false;
    }

    return true;
  }

  private getSeason(latitude: number): string {
    const month = new Date().getMonth();
    // Ghana: rainy Mar-Oct (months 2-9), dry Nov-Feb (months 10-1)
    return month >= 2 && month <= 9 ? 'rainy' : 'dry';
  }

  private async cacheAlerts(alerts: RiskAlert[]): Promise<void> {
    try {
      const db = await openDatabaseAsync('cropcare.db');

      // Clear old alerts
      await db.execAsync(`DELETE FROM risk_snapshots WHERE valid_to < datetime('now')`);

      // Insert new alerts
      for (const alert of alerts) {
        await db.execAsync(`
          INSERT OR REPLACE INTO risk_snapshots (id, crop, disease, level, alert, valid_from, valid_to, created_at)
          VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now', '+7 days'), datetime('now'))
        `, [alert.id, alert.crop, alert.disease, alert.riskLevel, alert.alert]);
      }
    } catch (error) {
      console.error('Error caching alerts:', error);
    }
  }

  private async getCachedAlerts(): Promise<RiskAlert[]> {
    try {
      const db = await openDatabaseAsync('cropcare.db');
      const results = await db.getAllAsync(`
        SELECT id, crop, disease, level as riskLevel, alert, valid_from as validFrom, valid_to as validTo
        FROM risk_snapshots
        WHERE valid_to > datetime('now')
        ORDER BY
          CASE WHEN level = 'high' THEN 0 WHEN level = 'medium' THEN 1 ELSE 2 END,
          crop ASC
      `);

      return results.map((row: any) => ({
        ...row,
        validFrom: new Date(row.validFrom),
        validTo: new Date(row.validTo),
      }));
    } catch (error) {
      console.error('Error fetching cached alerts:', error);
      return [];
    }
  }

  async getAlerts(): Promise<RiskAlert[]> {
    return this.getCachedAlerts();
  }
}
