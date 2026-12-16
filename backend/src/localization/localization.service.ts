import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

type MessageTemplateMap = Record<string, string>;

const SYSTEM_TRANSLATIONS: Record<string, MessageTemplateMap> = {
  en: {
    'reminder.daily_activity.title': 'Upcoming Activity: {{title}}',
    'reminder.daily_activity.body':
      'Scheduled at {{startTime}} ({{offset}} before start). Confirm to acknowledge or open to view.',
    'reminder.weekly_prep.title': 'Weekly Planning Preparation ({{periodKey}})',
    'reminder.weekly_prep.body':
      'Review your {{planCount}} weekly plan(s) before the new week begins on Monday.',
    'reminder.weekly_start.title': 'Week Started ({{periodKey}})',
    'reminder.weekly_start.body':
      'Your weekly plan period ({{periodKey}}) has started. Review your priorities and confirm.',
    'reminder.monthly_prep.title':
      'Monthly Planning Preparation ({{periodKey}})',
    'reminder.monthly_prep.body':
      'Your monthly plan period ({{periodKey}}) starts in {{offset}}. Review and prepare your plans.',
    'reminder.monthly_start.title': 'Month Started ({{periodKey}})',
    'reminder.monthly_start.body':
      'Your monthly plan period ({{periodKey}}) has begun. Review your goals and confirm.',
    'reminder.annual_prep.title': 'Annual Planning Preparation ({{periodKey}})',
    'reminder.annual_prep.body':
      'Your annual plan for {{periodKey}} begins in {{offset}}. Review your yearly goals.',
    'reminder.annual_start.title': 'New Planning Year Started ({{periodKey}})',
    'reminder.annual_start.body':
      'Your annual plan for {{periodKey}} has started. Review and confirm your annual roadmap.',
    'activity.missed.title': 'Activity Missed: {{title}}',
    'activity.missed.body':
      '{{title}} was not completed before its scheduled deadline and has been marked Missed.',
  },
  am: {
    'reminder.daily_activity.title': 'የሚቀጥል እንቅስቃሴ፦ {{title}}',
    'reminder.daily_activity.body':
      'በ {{startTime}} ተይዟል (ከመጀመሩ {{offset}} በፊት)። ለማረጋገጥ ወይም ለመክፈት ይምረጡ።',
    'reminder.weekly_prep.title': 'የሳምንት እቅድ ዝግጅት ({{periodKey}})',
    'reminder.weekly_prep.body':
      'አዲሱ ሳምንት ሰኞ ከመጀመሩ በፊት {{planCount}} የሳምንት እቅድ(ዎች)ዎን ይገምግሙ።',
    'reminder.weekly_start.title': 'ሳምንቱ ተጀምሯል ({{periodKey}})',
    'reminder.weekly_start.body':
      'የሳምንት እቅድ ጊዜዎ ({{periodKey}}) ተጀምሯል። ቅድሚያ የሚሰጧቸውን ይገምግሙ እና ያረጋግጡ።',
    'reminder.monthly_prep.title': 'የወር እቅድ ዝግጅት ({{periodKey}})',
    'reminder.monthly_prep.body':
      'የወር እቅድ ጊዜዎ ({{periodKey}}) በ {{offset}} ውስጥ ይጀምራል። እቅዶችዎን ያዘጋጁ።',
    'reminder.monthly_start.title': 'ወሩ ተጀምሯል ({{periodKey}})',
    'reminder.monthly_start.body':
      'የወር እቅድ ጊዜዎ ({{periodKey}}) ተጀምሯል። ግቦችዎን ይገምግሙ እና ያረጋግጡ።',
    'reminder.annual_prep.title': 'የዓመት እቅድ ዝግጅት ({{periodKey}})',
    'reminder.annual_prep.body':
      'የ {{periodKey}} የዓመት እቅድዎ በ {{offset}} ውስጥ ይጀምራል። ዓመታዊ ግቦችዎን ይገምግሙ።',
    'reminder.annual_start.title': 'አዲስ የእቅድ ዓመት ተጀምሯል ({{periodKey}})',
    'reminder.annual_start.body':
      'የ {{periodKey}} ዓመታዊ እቅድዎ ተጀምሯል። ዓመታዊ እቅድዎን ይገምግሙ እና ያረጋግጡ።',
    'activity.missed.title': 'ያመለጠ እንቅስቃሴ፦ {{title}}',
    'activity.missed.body':
      '{{title}} በተያዘለት የመጨረሻ ጊዜ ስላልተጠናቀቀ እንዳመለጠ (Missed) ተመዝግቧል።',
  },
};

@Injectable()
export class LocalizationService {
  constructor(private readonly prisma: PrismaService) {}

  async getSupportedLanguages(includeDisabled = false) {
    return this.prisma.supportedLanguage.findMany({
      where: includeDisabled ? undefined : { enabled: true },
      orderBy: [{ isDefault: 'desc' }, { code: 'asc' }],
    });
  }

  translate(
    locale: string | undefined,
    key: string,
    params: Record<string, string | number> = {},
  ): { text: string; resolvedLocale: string } {
    const normalized = (locale ?? 'en').toLowerCase();
    const dict = SYSTEM_TRANSLATIONS[normalized] ?? SYSTEM_TRANSLATIONS.en;
    const template = dict[key] ?? SYSTEM_TRANSLATIONS.en[key] ?? key;
    const resolvedLocale = dict[key] ? normalized : 'en';

    const text = template.replace(/\{\{(\w+)\}\}/g, (_m, p1: string) =>
      params[p1] !== undefined ? String(params[p1]) : `{{${p1}}}`,
    );

    return { text, resolvedLocale };
  }
}
