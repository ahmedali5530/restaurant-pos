import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCALES = ['en', 'tr', 'de', 'es', 'fr', 'it', 'nl', 'pt-br', 'ru', 'ar'];

const COPY = {
  en: {
    admin: {
      promptWritePreview: 'Proposed {{tool}} with {{count}} record(s). Nothing is saved until a recipient confirms.',
      smtpRequired: 'SMTP is not configured',
      smsRequired: 'Twilio SMS is not configured',
      whatsappRequired: 'Twilio WhatsApp is not configured',
      propose_write: 'Propose write',
      sms: 'SMS',
      whatsapp: 'WhatsApp',
    },
    inbox: {
      writeDenied: 'You do not have permission to confirm this change',
      writeBlocked: 'This proposal has errors and cannot be applied',
      writeCancelled: 'Proposal discarded',
      writeLoading: 'Loading proposal…',
      writeCancel: 'Cancel',
    },
    integrations: {
      twilio: { accountSid: 'Account SID', authToken: 'Auth token', authTokenKeep: 'Auth token (leave blank to keep)' },
      twilioSms: {
        title: 'Notification SMS (Twilio)',
        help: 'Used to send automation-rule SMS. The auth token is stored only on the API server.',
        from: 'SMS from number',
        save: 'Save Twilio SMS',
        saved: 'Twilio SMS settings saved',
        testTo: 'Send test SMS to',
        test: 'Send test SMS',
        testSent: 'Test SMS sent',
      },
      twilioWhatsapp: {
        title: 'Notification WhatsApp (Twilio)',
        help: 'Used to send automation-rule WhatsApp messages. The auth token is stored only on the API server.',
        from: 'WhatsApp from number',
        save: 'Save Twilio WhatsApp',
        saved: 'Twilio WhatsApp settings saved',
        testTo: 'Send test WhatsApp to',
        test: 'Send test WhatsApp',
        testSent: 'Test WhatsApp sent',
      },
    },
  },
  tr: {
    admin: {
      promptWritePreview: '{{tool}} için {{count}} kayıt önerildi. Bir alıcı onaylayana kadar hiçbir şey kaydedilmez.',
      smtpRequired: 'SMTP yapılandırılmadı',
      smsRequired: 'Twilio SMS yapılandırılmadı',
      whatsappRequired: 'Twilio WhatsApp yapılandırılmadı',
      propose_write: 'Yazma öner',
      sms: 'SMS',
      whatsapp: 'WhatsApp',
    },
    inbox: {
      writeDenied: 'Bu değişikliği onaylama izniniz yok',
      writeBlocked: 'Bu öneride hatalar var ve uygulanamaz',
      writeCancelled: 'Öneri iptal edildi',
      writeLoading: 'Öneri yükleniyor…',
      writeCancel: 'İptal',
    },
    integrations: {
      twilio: { accountSid: 'Hesap SID', authToken: 'Kimlik jetonu', authTokenKeep: 'Kimlik jetonu (korumak için boş bırakın)' },
      twilioSms: {
        title: 'Bildirim SMS (Twilio)',
        help: 'Otomasyon kuralı SMS’leri için kullanılır. Kimlik jetonu yalnızca API sunucusunda saklanır.',
        from: 'SMS gönderen numara',
        save: 'Twilio SMS kaydet',
        saved: 'Twilio SMS ayarları kaydedildi',
        testTo: 'Test SMS gönder',
        test: 'Test SMS gönder',
        testSent: 'Test SMS gönderildi',
      },
      twilioWhatsapp: {
        title: 'Bildirim WhatsApp (Twilio)',
        help: 'Otomasyon kuralı WhatsApp mesajları için kullanılır. Kimlik jetonu yalnızca API sunucusunda saklanır.',
        from: 'WhatsApp gönderen numara',
        save: 'Twilio WhatsApp kaydet',
        saved: 'Twilio WhatsApp ayarları kaydedildi',
        testTo: 'Test WhatsApp gönder',
        test: 'Test WhatsApp gönder',
        testSent: 'Test WhatsApp gönderildi',
      },
    },
  },
  de: {
    admin: {
      promptWritePreview: '{{tool}} mit {{count}} Datensatz/Datensätzen vorgeschlagen. Nichts wird gespeichert, bis ein Empfänger bestätigt.',
      smtpRequired: 'SMTP ist nicht konfiguriert',
      smsRequired: 'Twilio SMS ist nicht konfiguriert',
      whatsappRequired: 'Twilio WhatsApp ist nicht konfiguriert',
      propose_write: 'Schreiben vorschlagen',
      sms: 'SMS',
      whatsapp: 'WhatsApp',
    },
    inbox: {
      writeDenied: 'Sie haben keine Berechtigung, diese Änderung zu bestätigen',
      writeBlocked: 'Dieser Vorschlag enthält Fehler und kann nicht angewendet werden',
      writeCancelled: 'Vorschlag verworfen',
      writeLoading: 'Vorschlag wird geladen…',
      writeCancel: 'Abbrechen',
    },
    integrations: {
      twilio: { accountSid: 'Konto-SID', authToken: 'Auth-Token', authTokenKeep: 'Auth-Token (leer lassen zum Behalten)' },
      twilioSms: {
        title: 'Benachrichtigungs-SMS (Twilio)',
        help: 'Für SMS aus Automatisierungsregeln. Das Auth-Token bleibt nur auf dem API-Server.',
        from: 'SMS-Absendernummer',
        save: 'Twilio SMS speichern',
        saved: 'Twilio-SMS-Einstellungen gespeichert',
        testTo: 'Test-SMS senden an',
        test: 'Test-SMS senden',
        testSent: 'Test-SMS gesendet',
      },
      twilioWhatsapp: {
        title: 'Benachrichtigungs-WhatsApp (Twilio)',
        help: 'Für WhatsApp-Nachrichten aus Automatisierungsregeln. Das Auth-Token bleibt nur auf dem API-Server.',
        from: 'WhatsApp-Absendernummer',
        save: 'Twilio WhatsApp speichern',
        saved: 'Twilio-WhatsApp-Einstellungen gespeichert',
        testTo: 'Test-WhatsApp senden an',
        test: 'Test-WhatsApp senden',
        testSent: 'Test-WhatsApp gesendet',
      },
    },
  },
  es: {
    admin: {
      promptWritePreview: 'Se propuso {{tool}} con {{count}} registro(s). No se guarda nada hasta que un destinatario confirme.',
      smtpRequired: 'SMTP no está configurado',
      smsRequired: 'Twilio SMS no está configurado',
      whatsappRequired: 'Twilio WhatsApp no está configurado',
      propose_write: 'Proponer escritura',
      sms: 'SMS',
      whatsapp: 'WhatsApp',
    },
    inbox: {
      writeDenied: 'No tiene permiso para confirmar este cambio',
      writeBlocked: 'Esta propuesta tiene errores y no se puede aplicar',
      writeCancelled: 'Propuesta descartada',
      writeLoading: 'Cargando propuesta…',
      writeCancel: 'Cancelar',
    },
    integrations: {
      twilio: { accountSid: 'SID de cuenta', authToken: 'Token de autenticación', authTokenKeep: 'Token (déjelo en blanco para conservar)' },
      twilioSms: {
        title: 'SMS de notificaciones (Twilio)',
        help: 'Se usa para SMS de reglas. El token se guarda solo en el servidor API.',
        from: 'Número de origen SMS',
        save: 'Guardar Twilio SMS',
        saved: 'Ajustes de Twilio SMS guardados',
        testTo: 'Enviar SMS de prueba a',
        test: 'Enviar SMS de prueba',
        testSent: 'SMS de prueba enviado',
      },
      twilioWhatsapp: {
        title: 'WhatsApp de notificaciones (Twilio)',
        help: 'Se usa para WhatsApp de reglas. El token se guarda solo en el servidor API.',
        from: 'Número de origen WhatsApp',
        save: 'Guardar Twilio WhatsApp',
        saved: 'Ajustes de Twilio WhatsApp guardados',
        testTo: 'Enviar WhatsApp de prueba a',
        test: 'Enviar WhatsApp de prueba',
        testSent: 'WhatsApp de prueba enviado',
      },
    },
  },
  fr: {
    admin: {
      promptWritePreview: '{{tool}} proposé avec {{count}} enregistrement(s). Rien n’est enregistré tant qu’un destinataire n’a pas confirmé.',
      smtpRequired: 'SMTP n’est pas configuré',
      smsRequired: 'Twilio SMS n’est pas configuré',
      whatsappRequired: 'Twilio WhatsApp n’est pas configuré',
      propose_write: 'Proposer une écriture',
      sms: 'SMS',
      whatsapp: 'WhatsApp',
    },
    inbox: {
      writeDenied: 'Vous n’avez pas l’autorisation de confirmer ce changement',
      writeBlocked: 'Cette proposition contient des erreurs et ne peut pas être appliquée',
      writeCancelled: 'Proposition abandonnée',
      writeLoading: 'Chargement de la proposition…',
      writeCancel: 'Annuler',
    },
    integrations: {
      twilio: { accountSid: 'SID du compte', authToken: 'Jeton d’authentification', authTokenKeep: 'Jeton (laisser vide pour conserver)' },
      twilioSms: {
        title: 'SMS de notification (Twilio)',
        help: 'Utilisé pour les SMS des règles. Le jeton reste uniquement sur le serveur API.',
        from: 'Numéro d’envoi SMS',
        save: 'Enregistrer Twilio SMS',
        saved: 'Paramètres Twilio SMS enregistrés',
        testTo: 'Envoyer un SMS de test à',
        test: 'Envoyer un SMS de test',
        testSent: 'SMS de test envoyé',
      },
      twilioWhatsapp: {
        title: 'WhatsApp de notification (Twilio)',
        help: 'Utilisé pour les messages WhatsApp des règles. Le jeton reste uniquement sur le serveur API.',
        from: 'Numéro d’envoi WhatsApp',
        save: 'Enregistrer Twilio WhatsApp',
        saved: 'Paramètres Twilio WhatsApp enregistrés',
        testTo: 'Envoyer un WhatsApp de test à',
        test: 'Envoyer un WhatsApp de test',
        testSent: 'WhatsApp de test envoyé',
      },
    },
  },
  it: {
    admin: {
      promptWritePreview: 'Proposto {{tool}} con {{count}} record. Nulla viene salvato finché un destinatario non conferma.',
      smtpRequired: 'SMTP non è configurato',
      smsRequired: 'Twilio SMS non è configurato',
      whatsappRequired: 'Twilio WhatsApp non è configurato',
      propose_write: 'Proponi scrittura',
      sms: 'SMS',
      whatsapp: 'WhatsApp',
    },
    inbox: {
      writeDenied: 'Non hai il permesso di confermare questa modifica',
      writeBlocked: 'Questa proposta contiene errori e non può essere applicata',
      writeCancelled: 'Proposta scartata',
      writeLoading: 'Caricamento proposta…',
      writeCancel: 'Annulla',
    },
    integrations: {
      twilio: { accountSid: 'SID account', authToken: 'Token di autenticazione', authTokenKeep: 'Token (lascia vuoto per mantenere)' },
      twilioSms: {
        title: 'SMS di notifica (Twilio)',
        help: 'Usato per gli SMS delle regole. Il token resta solo sul server API.',
        from: 'Numero mittente SMS',
        save: 'Salva Twilio SMS',
        saved: 'Impostazioni Twilio SMS salvate',
        testTo: 'Invia SMS di prova a',
        test: 'Invia SMS di prova',
        testSent: 'SMS di prova inviato',
      },
      twilioWhatsapp: {
        title: 'WhatsApp di notifica (Twilio)',
        help: 'Usato per i messaggi WhatsApp delle regole. Il token resta solo sul server API.',
        from: 'Numero mittente WhatsApp',
        save: 'Salva Twilio WhatsApp',
        saved: 'Impostazioni Twilio WhatsApp salvate',
        testTo: 'Invia WhatsApp di prova a',
        test: 'Invia WhatsApp di prova',
        testSent: 'WhatsApp di prova inviato',
      },
    },
  },
  nl: {
    admin: {
      promptWritePreview: '{{tool}} voorgesteld met {{count}} record(s). Er wordt niets opgeslagen tot een ontvanger bevestigt.',
      smtpRequired: 'SMTP is niet geconfigureerd',
      smsRequired: 'Twilio SMS is niet geconfigureerd',
      whatsappRequired: 'Twilio WhatsApp is niet geconfigureerd',
      propose_write: 'Schrijven voorstellen',
      sms: 'SMS',
      whatsapp: 'WhatsApp',
    },
    inbox: {
      writeDenied: 'U heeft geen toestemming om deze wijziging te bevestigen',
      writeBlocked: 'Dit voorstel bevat fouten en kan niet worden toegepast',
      writeCancelled: 'Voorstel verwijderd',
      writeLoading: 'Voorstel laden…',
      writeCancel: 'Annuleren',
    },
    integrations: {
      twilio: { accountSid: 'Account-SID', authToken: 'Auth-token', authTokenKeep: 'Auth-token (leeg laten om te behouden)' },
      twilioSms: {
        title: 'Meldings-SMS (Twilio)',
        help: 'Gebruikt voor SMS van automatiseringsregels. Het token blijft alleen op de API-server.',
        from: 'SMS-afzendernummer',
        save: 'Twilio SMS opslaan',
        saved: 'Twilio SMS-instellingen opgeslagen',
        testTo: 'Test-SMS sturen naar',
        test: 'Test-SMS sturen',
        testSent: 'Test-SMS verzonden',
      },
      twilioWhatsapp: {
        title: 'Meldings-WhatsApp (Twilio)',
        help: 'Gebruikt voor WhatsApp-berichten van regels. Het token blijft alleen op de API-server.',
        from: 'WhatsApp-afzendernummer',
        save: 'Twilio WhatsApp opslaan',
        saved: 'Twilio WhatsApp-instellingen opgeslagen',
        testTo: 'Test-WhatsApp sturen naar',
        test: 'Test-WhatsApp sturen',
        testSent: 'Test-WhatsApp verzonden',
      },
    },
  },
  'pt-br': {
    admin: {
      promptWritePreview: '{{tool}} proposto com {{count}} registro(s). Nada é salvo até um destinatário confirmar.',
      smtpRequired: 'SMTP não está configurado',
      smsRequired: 'Twilio SMS não está configurado',
      whatsappRequired: 'Twilio WhatsApp não está configurado',
      propose_write: 'Propor gravação',
      sms: 'SMS',
      whatsapp: 'WhatsApp',
    },
    inbox: {
      writeDenied: 'Você não tem permissão para confirmar esta alteração',
      writeBlocked: 'Esta proposta tem erros e não pode ser aplicada',
      writeCancelled: 'Proposta descartada',
      writeLoading: 'Carregando proposta…',
      writeCancel: 'Cancelar',
    },
    integrations: {
      twilio: { accountSid: 'SID da conta', authToken: 'Token de autenticação', authTokenKeep: 'Token (deixe em branco para manter)' },
      twilioSms: {
        title: 'SMS de notificação (Twilio)',
        help: 'Usado para SMS das regras. O token fica apenas no servidor da API.',
        from: 'Número de origem SMS',
        save: 'Salvar Twilio SMS',
        saved: 'Configurações do Twilio SMS salvas',
        testTo: 'Enviar SMS de teste para',
        test: 'Enviar SMS de teste',
        testSent: 'SMS de teste enviado',
      },
      twilioWhatsapp: {
        title: 'WhatsApp de notificação (Twilio)',
        help: 'Usado para WhatsApp das regras. O token fica apenas no servidor da API.',
        from: 'Número de origem WhatsApp',
        save: 'Salvar Twilio WhatsApp',
        saved: 'Configurações do Twilio WhatsApp salvas',
        testTo: 'Enviar WhatsApp de teste para',
        test: 'Enviar WhatsApp de teste',
        testSent: 'WhatsApp de teste enviado',
      },
    },
  },
  ru: {
    admin: {
      promptWritePreview: 'Предложено {{tool}} с {{count}} записью(ями). Ничего не сохраняется, пока получатель не подтвердит.',
      smtpRequired: 'SMTP не настроен',
      smsRequired: 'Twilio SMS не настроен',
      whatsappRequired: 'Twilio WhatsApp не настроен',
      propose_write: 'Предложить запись',
      sms: 'SMS',
      whatsapp: 'WhatsApp',
    },
    inbox: {
      writeDenied: 'У вас нет права подтвердить это изменение',
      writeBlocked: 'В этом предложении есть ошибки, его нельзя применить',
      writeCancelled: 'Предложение отклонено',
      writeLoading: 'Загрузка предложения…',
      writeCancel: 'Отмена',
    },
    integrations: {
      twilio: { accountSid: 'SID аккаунта', authToken: 'Токен авторизации', authTokenKeep: 'Токен (оставьте пустым, чтобы сохранить)' },
      twilioSms: {
        title: 'SMS уведомлений (Twilio)',
        help: 'Используется для SMS правил. Токен хранится только на API-сервере.',
        from: 'Номер отправителя SMS',
        save: 'Сохранить Twilio SMS',
        saved: 'Настройки Twilio SMS сохранены',
        testTo: 'Отправить тестовое SMS на',
        test: 'Отправить тестовое SMS',
        testSent: 'Тестовое SMS отправлено',
      },
      twilioWhatsapp: {
        title: 'WhatsApp уведомлений (Twilio)',
        help: 'Используется для WhatsApp правил. Токен хранится только на API-сервере.',
        from: 'Номер отправителя WhatsApp',
        save: 'Сохранить Twilio WhatsApp',
        saved: 'Настройки Twilio WhatsApp сохранены',
        testTo: 'Отправить тестовый WhatsApp на',
        test: 'Отправить тестовый WhatsApp',
        testSent: 'Тестовый WhatsApp отправлен',
      },
    },
  },
  ar: {
    admin: {
      promptWritePreview: 'تم اقتراح {{tool}} مع {{count}} سجل. لا يُحفظ شيء حتى يؤكد المستلم.',
      smtpRequired: 'SMTP غير مُعد',
      smsRequired: 'Twilio SMS غير مُعد',
      whatsappRequired: 'Twilio WhatsApp غير مُعد',
      propose_write: 'اقتراح كتابة',
      sms: 'رسالة نصية',
      whatsapp: 'واتساب',
    },
    inbox: {
      writeDenied: 'ليست لديك صلاحية تأكيد هذا التغيير',
      writeBlocked: 'يحتوي هذا الاقتراح على أخطاء ولا يمكن تطبيقه',
      writeCancelled: 'تم تجاهل الاقتراح',
      writeLoading: 'جارٍ تحميل الاقتراح…',
      writeCancel: 'إلغاء',
    },
    integrations: {
      twilio: { accountSid: 'معرّف الحساب', authToken: 'رمز المصادقة', authTokenKeep: 'رمز المصادقة (اتركه فارغًا للإبقاء)' },
      twilioSms: {
        title: 'رسائل الإشعارات (Twilio)',
        help: 'يُستخدم لإرسال رسائل قواعد الأتمتة. يُحفظ الرمز على خادم الواجهة فقط.',
        from: 'رقم مرسل الرسائل',
        save: 'حفظ Twilio SMS',
        saved: 'تم حفظ إعدادات Twilio SMS',
        testTo: 'إرسال رسالة تجريبية إلى',
        test: 'إرسال رسالة تجريبية',
        testSent: 'تم إرسال الرسالة التجريبية',
      },
      twilioWhatsapp: {
        title: 'واتساب الإشعارات (Twilio)',
        help: 'يُستخدم لإرسال واتساب قواعد الأتمتة. يُحفظ الرمز على خادم الواجهة فقط.',
        from: 'رقم مرسل واتساب',
        save: 'حفظ Twilio WhatsApp',
        saved: 'تم حفظ إعدادات Twilio WhatsApp',
        testTo: 'إرسال واتساب تجريبي إلى',
        test: 'إرسال واتساب تجريبي',
        testSent: 'تم إرسال واتساب التجريبي',
      },
    },
  },
};

for (const locale of LOCALES) {
  const copy = COPY[locale];
  const adminPath = path.join(ROOT, 'src/locales', locale, 'admin.json');
  const commonPath = path.join(ROOT, 'src/locales', locale, 'common.json');
  const integrationsPath = path.join(ROOT, 'src/locales', locale, 'integrations.json');
  const admin = JSON.parse(fs.readFileSync(adminPath, 'utf8'));
  const common = JSON.parse(fs.readFileSync(commonPath, 'utf8'));
  const integrations = JSON.parse(fs.readFileSync(integrationsPath, 'utf8'));

  Object.assign(admin.automationRules, {
    promptWritePreview: copy.admin.promptWritePreview,
    smtpRequired: copy.admin.smtpRequired,
    smsRequired: copy.admin.smsRequired,
    whatsappRequired: copy.admin.whatsappRequired,
  });
  admin.automationRules.actions.propose_write = copy.admin.propose_write;
  admin.automationRules.channelOptions.sms = copy.admin.sms;
  admin.automationRules.channelOptions.whatsapp = copy.admin.whatsapp;
  Object.assign(common.inbox, copy.inbox);
  Object.assign(integrations, copy.integrations);

  fs.writeFileSync(adminPath, `${JSON.stringify(admin, null, 2)}\n`);
  fs.writeFileSync(commonPath, `${JSON.stringify(common, null, 2)}\n`);
  fs.writeFileSync(integrationsPath, `${JSON.stringify(integrations, null, 2)}\n`);
}

console.log('Patched remaining automation locales');
