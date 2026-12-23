import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCALES = ['en', 'tr', 'de', 'es', 'fr', 'it', 'nl', 'pt-br', 'ru', 'ar'];

const T = {
  en: {
    phone: 'Phone', email: 'Email', whatsapp: 'WhatsApp',
    automationRulesTab: 'Automation rules',
    inbox: { open: 'Notifications', title: 'Inbox', markRead: 'Mark read', markAllRead: 'Mark all read', empty: 'No notifications' },
    smtp: { title: 'Notification email (SMTP)', help: 'Used to send automation-rule email. The password is stored only on the API server.', host: 'SMTP host', port: 'Port', username: 'Username', password: 'Password', passwordKeep: 'Password (leave blank to keep)', from: 'From address', secure: 'Use TLS', save: 'Save SMTP', saved: 'SMTP settings saved', testTo: 'Send test to', test: 'Send test', testSent: 'Test email sent' },
    rules: {
      entity: 'Automation rule', trigger: 'Trigger', scheduleTime: 'Schedule time', scheduleDays: 'Days', action: 'Action', channels: 'Channels', recipientUsers: 'Recipient users', recipientRoles: 'Recipient roles', message: 'Message', runNow: 'Run now', running: 'Running rule…', notFound: 'Rule not found', create: 'Create automation rule', update: 'Update {{name}}', recipientsRequired: 'Select at least one user or role', messageRequired: 'Message is required for send message', runSuccess: 'Delivered {{delivered}}, skipped {{skipped}}',
      actions: { send_sales_snapshot: 'Send sales snapshot', send_message: 'Send message' },
      channelOptions: { in_app: 'In-app', email: 'Email' },
      days: { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' },
    },
    button: 'Automation rule',
    del: 'Delete automation rule {{name}}',
    perms: {
      'admin.automation_rules': 'Automation rules',
      'admin.automation_rules.create': 'Create automation rules',
      'admin.automation_rules.update': 'Update automation rules',
      'admin.automation_rules.delete': 'Delete automation rules',
      'admin.automation_rules.run': 'Run automation rules',
    },
  },
};

const copies = {
  tr: { phone: 'Telefon', email: 'E-posta', whatsapp: 'WhatsApp', automationRulesTab: 'Otomasyon kuralları', button: 'Otomasyon kuralı', del: '{{name}} otomasyon kuralını sil' },
  de: { phone: 'Telefon', email: 'E-Mail', whatsapp: 'WhatsApp', automationRulesTab: 'Automatisierungsregeln', button: 'Automatisierungsregel', del: 'Automatisierungsregel {{name}} löschen' },
  es: { phone: 'Teléfono', email: 'Correo', whatsapp: 'WhatsApp', automationRulesTab: 'Reglas de automatización', button: 'Regla de automatización', del: 'Eliminar regla {{name}}' },
  fr: { phone: 'Téléphone', email: 'E-mail', whatsapp: 'WhatsApp', automationRulesTab: 'Règles d’automatisation', button: 'Règle d’automatisation', del: 'Supprimer la règle {{name}}' },
  it: { phone: 'Telefono', email: 'Email', whatsapp: 'WhatsApp', automationRulesTab: 'Regole di automazione', button: 'Regola di automazione', del: 'Elimina regola {{name}}' },
  nl: { phone: 'Telefoon', email: 'E-mail', whatsapp: 'WhatsApp', automationRulesTab: 'Automatiseringsregels', button: 'Automatiseringsregel', del: 'Automatiseringsregel {{name}} verwijderen' },
  'pt-br': { phone: 'Telefone', email: 'E-mail', whatsapp: 'WhatsApp', automationRulesTab: 'Regras de automação', button: 'Regra de automação', del: 'Excluir regra {{name}}' },
  ru: { phone: 'Телефон', email: 'Эл. почта', whatsapp: 'WhatsApp', automationRulesTab: 'Правила автоматизации', button: 'Правило автоматизации', del: 'Удалить правило {{name}}' },
  ar: { phone: 'الهاتف', email: 'البريد الإلكتروني', whatsapp: 'واتساب', automationRulesTab: 'قواعد الأتمتة', button: 'قاعدة أتمتة', del: 'حذف قاعدة {{name}}' },
};

const inboxI18n = {
  tr: { open: 'Bildirimler', title: 'Gelen kutusu', markRead: 'Okundu işaretle', markAllRead: 'Tümünü okundu işaretle', empty: 'Bildirim yok' },
  de: { open: 'Benachrichtigungen', title: 'Posteingang', markRead: 'Als gelesen markieren', markAllRead: 'Alle als gelesen markieren', empty: 'Keine Benachrichtigungen' },
  es: { open: 'Notificaciones', title: 'Bandeja', markRead: 'Marcar leído', markAllRead: 'Marcar todo leído', empty: 'No hay notificaciones' },
  fr: { open: 'Notifications', title: 'Boîte de réception', markRead: 'Marquer comme lu', markAllRead: 'Tout marquer comme lu', empty: 'Aucune notification' },
  it: { open: 'Notifiche', title: 'Posta in arrivo', markRead: 'Segna come letto', markAllRead: 'Segna tutto come letto', empty: 'Nessuna notifica' },
  nl: { open: 'Meldingen', title: 'Inbox', markRead: 'Markeer als gelezen', markAllRead: 'Alles als gelezen markeren', empty: 'Geen meldingen' },
  'pt-br': { open: 'Notificações', title: 'Caixa de entrada', markRead: 'Marcar como lida', markAllRead: 'Marcar todas como lidas', empty: 'Nenhuma notificação' },
  ru: { open: 'Уведомления', title: 'Входящие', markRead: 'Отметить прочитанным', markAllRead: 'Отметить все прочитанными', empty: 'Нет уведомлений' },
  ar: { open: 'الإشعارات', title: 'الوارد', markRead: 'تعليم كمقروء', markAllRead: 'تعليم الكل كمقروء', empty: 'لا توجد إشعارات' },
};

const smtpI18n = {
  tr: { title: 'Bildirim e-postası (SMTP)', help: 'Otomasyon kuralı e-postaları için kullanılır. Şifre yalnızca API sunucusunda saklanır.', host: 'SMTP sunucusu', port: 'Port', username: 'Kullanıcı adı', password: 'Şifre', passwordKeep: 'Şifre (korumak için boş bırakın)', from: 'Gönderen adresi', secure: 'TLS kullan', save: 'SMTP kaydet', saved: 'SMTP ayarları kaydedildi', testTo: 'Test gönder', test: 'Test gönder', testSent: 'Test e-postası gönderildi' },
  de: { title: 'Benachrichtigungs-E-Mail (SMTP)', help: 'Für E-Mails aus Automatisierungsregeln. Das Passwort bleibt nur auf dem API-Server.', host: 'SMTP-Host', port: 'Port', username: 'Benutzername', password: 'Passwort', passwordKeep: 'Passwort (leer lassen zum Behalten)', from: 'Absenderadresse', secure: 'TLS verwenden', save: 'SMTP speichern', saved: 'SMTP-Einstellungen gespeichert', testTo: 'Test senden an', test: 'Test senden', testSent: 'Test-E-Mail gesendet' },
  es: { title: 'Correo de notificaciones (SMTP)', help: 'Se usa para enviar correos de reglas. La contraseña solo se guarda en el servidor API.', host: 'Host SMTP', port: 'Puerto', username: 'Usuario', password: 'Contraseña', passwordKeep: 'Contraseña (dejar en blanco para conservar)', from: 'Dirección de envío', secure: 'Usar TLS', save: 'Guardar SMTP', saved: 'Ajustes SMTP guardados', testTo: 'Enviar prueba a', test: 'Enviar prueba', testSent: 'Correo de prueba enviado' },
  fr: { title: 'E-mail de notification (SMTP)', help: 'Utilisé pour les e-mails des règles. Le mot de passe reste uniquement sur le serveur API.', host: 'Hôte SMTP', port: 'Port', username: 'Identifiant', password: 'Mot de passe', passwordKeep: 'Mot de passe (laisser vide pour conserver)', from: 'Adresse d’expéditeur', secure: 'Utiliser TLS', save: 'Enregistrer SMTP', saved: 'Paramètres SMTP enregistrés', testTo: 'Envoyer un test à', test: 'Envoyer un test', testSent: 'E-mail de test envoyé' },
  it: { title: 'Email di notifica (SMTP)', help: 'Usato per le email delle regole. La password resta solo sul server API.', host: 'Host SMTP', port: 'Porta', username: 'Nome utente', password: 'Password', passwordKeep: 'Password (lascia vuoto per mantenere)', from: 'Indirizzo mittente', secure: 'Usa TLS', save: 'Salva SMTP', saved: 'Impostazioni SMTP salvate', testTo: 'Invia prova a', test: 'Invia prova', testSent: 'Email di prova inviata' },
  nl: { title: 'Meldingsmail (SMTP)', help: 'Gebruikt voor e-mail van automatiseringsregels. Het wachtwoord blijft alleen op de API-server.', host: 'SMTP-host', port: 'Poort', username: 'Gebruikersnaam', password: 'Wachtwoord', passwordKeep: 'Wachtwoord (leeg laten om te behouden)', from: 'Afzenderadres', secure: 'TLS gebruiken', save: 'SMTP opslaan', saved: 'SMTP-instellingen opgeslagen', testTo: 'Test sturen naar', test: 'Test sturen', testSent: 'Testmail verzonden' },
  'pt-br': { title: 'E-mail de notificação (SMTP)', help: 'Usado para e-mails das regras. A senha fica apenas no servidor da API.', host: 'Host SMTP', port: 'Porta', username: 'Usuário', password: 'Senha', passwordKeep: 'Senha (deixe em branco para manter)', from: 'Endereço de envio', secure: 'Usar TLS', save: 'Salvar SMTP', saved: 'Configurações SMTP salvas', testTo: 'Enviar teste para', test: 'Enviar teste', testSent: 'E-mail de teste enviado' },
  ru: { title: 'Почта уведомлений (SMTP)', help: 'Используется для писем правил автоматизации. Пароль хранится только на API-сервере.', host: 'SMTP-хост', port: 'Порт', username: 'Имя пользователя', password: 'Пароль', passwordKeep: 'Пароль (оставьте пустым, чтобы сохранить)', from: 'Адрес отправителя', secure: 'Использовать TLS', save: 'Сохранить SMTP', saved: 'Настройки SMTP сохранены', testTo: 'Отправить тест на', test: 'Отправить тест', testSent: 'Тестовое письмо отправлено' },
  ar: { title: 'بريد الإشعارات (SMTP)', help: 'يُستخدم لإرسال بريد قواعد الأتمتة. تُحفظ كلمة المرور على خادم الواجهة فقط.', host: 'مضيف SMTP', port: 'المنفذ', username: 'اسم المستخدم', password: 'كلمة المرور', passwordKeep: 'كلمة المرور (اتركها فارغة للإبقاء)', from: 'عنوان المرسل', secure: 'استخدام TLS', save: 'حفظ SMTP', saved: 'تم حفظ إعدادات SMTP', testTo: 'إرسال اختبار إلى', test: 'إرسال اختبار', testSent: 'تم إرسال رسالة الاختبار' },
};

function rulesFor(lang) {
  if (lang === 'en') return T.en.rules;
  const map = {
    tr: { entity: 'Otomasyon kuralı', trigger: 'Tetikleyici', scheduleTime: 'Zaman', scheduleDays: 'Günler', action: 'Eylem', channels: 'Kanallar', recipientUsers: 'Alıcı kullanıcılar', recipientRoles: 'Alıcı roller', message: 'Mesaj', runNow: 'Şimdi çalıştır', running: 'Kural çalışıyor…', notFound: 'Kural bulunamadı', create: 'Otomasyon kuralı oluştur', update: '{{name}} güncelle', recipientsRequired: 'En az bir kullanıcı veya rol seçin', messageRequired: 'Mesaj göndermek için mesaj gerekli', runSuccess: '{{delivered}} teslim, {{skipped}} atlandı', actions: { send_sales_snapshot: 'Satış özeti gönder', send_message: 'Mesaj gönder' }, channelOptions: { in_app: 'Uygulama içi', email: 'E-posta' }, days: { mon: 'Pazartesi', tue: 'Salı', wed: 'Çarşamba', thu: 'Perşembe', fri: 'Cuma', sat: 'Cumartesi', sun: 'Pazar' } },
    de: { entity: 'Automatisierungsregel', trigger: 'Auslöser', scheduleTime: 'Uhrzeit', scheduleDays: 'Tage', action: 'Aktion', channels: 'Kanäle', recipientUsers: 'Empfänger', recipientRoles: 'Empfängerrollen', message: 'Nachricht', runNow: 'Jetzt ausführen', running: 'Regel wird ausgeführt…', notFound: 'Regel nicht gefunden', create: 'Automatisierungsregel erstellen', update: '{{name}} aktualisieren', recipientsRequired: 'Mindestens einen Benutzer oder eine Rolle wählen', messageRequired: 'Nachricht ist für Send message erforderlich', runSuccess: '{{delivered}} zugestellt, {{skipped}} übersprungen', actions: { send_sales_snapshot: 'Verkaufsübersicht senden', send_message: 'Nachricht senden' }, channelOptions: { in_app: 'In-App', email: 'E-Mail' }, days: { mon: 'Montag', tue: 'Dienstag', wed: 'Mittwoch', thu: 'Donnerstag', fri: 'Freitag', sat: 'Samstag', sun: 'Sonntag' } },
    es: { entity: 'Regla de automatización', trigger: 'Disparador', scheduleTime: 'Hora', scheduleDays: 'Días', action: 'Acción', channels: 'Canales', recipientUsers: 'Usuarios destinatarios', recipientRoles: 'Roles destinatarios', message: 'Mensaje', runNow: 'Ejecutar ahora', running: 'Ejecutando regla…', notFound: 'Regla no encontrada', create: 'Crear regla de automatización', update: 'Actualizar {{name}}', recipientsRequired: 'Seleccione al menos un usuario o rol', messageRequired: 'El mensaje es obligatorio para enviar mensaje', runSuccess: 'Entregados {{delivered}}, omitidos {{skipped}}', actions: { send_sales_snapshot: 'Enviar resumen de ventas', send_message: 'Enviar mensaje' }, channelOptions: { in_app: 'En la app', email: 'Correo' }, days: { mon: 'Lunes', tue: 'Martes', wed: 'Miércoles', thu: 'Jueves', fri: 'Viernes', sat: 'Sábado', sun: 'Domingo' } },
    fr: { entity: 'Règle d’automatisation', trigger: 'Déclencheur', scheduleTime: 'Heure', scheduleDays: 'Jours', action: 'Action', channels: 'Canaux', recipientUsers: 'Utilisateurs destinataires', recipientRoles: 'Rôles destinataires', message: 'Message', runNow: 'Exécuter maintenant', running: 'Exécution de la règle…', notFound: 'Règle introuvable', create: 'Créer une règle d’automatisation', update: 'Mettre à jour {{name}}', recipientsRequired: 'Sélectionnez au moins un utilisateur ou un rôle', messageRequired: 'Le message est requis pour envoyer un message', runSuccess: '{{delivered}} livrés, {{skipped}} ignorés', actions: { send_sales_snapshot: 'Envoyer un instantané des ventes', send_message: 'Envoyer un message' }, channelOptions: { in_app: 'Dans l’app', email: 'E-mail' }, days: { mon: 'Lundi', tue: 'Mardi', wed: 'Mercredi', thu: 'Jeudi', fri: 'Vendredi', sat: 'Samedi', sun: 'Dimanche' } },
    it: { entity: 'Regola di automazione', trigger: 'Trigger', scheduleTime: 'Orario', scheduleDays: 'Giorni', action: 'Azione', channels: 'Canali', recipientUsers: 'Utenti destinatari', recipientRoles: 'Ruoli destinatari', message: 'Messaggio', runNow: 'Esegui ora', running: 'Esecuzione regola…', notFound: 'Regola non trovata', create: 'Crea regola di automazione', update: 'Aggiorna {{name}}', recipientsRequired: 'Seleziona almeno un utente o un ruolo', messageRequired: 'Il messaggio è obbligatorio per invia messaggio', runSuccess: 'Consegnati {{delivered}}, saltati {{skipped}}', actions: { send_sales_snapshot: 'Invia riepilogo vendite', send_message: 'Invia messaggio' }, channelOptions: { in_app: 'In-app', email: 'Email' }, days: { mon: 'Lunedì', tue: 'Martedì', wed: 'Mercoledì', thu: 'Giovedì', fri: 'Venerdì', sat: 'Sabato', sun: 'Domenica' } },
    nl: { entity: 'Automatiseringsregel', trigger: 'Trigger', scheduleTime: 'Tijd', scheduleDays: 'Dagen', action: 'Actie', channels: 'Kanalen', recipientUsers: 'Ontvangers', recipientRoles: 'Ontvangerrollen', message: 'Bericht', runNow: 'Nu uitvoeren', running: 'Regel wordt uitgevoerd…', notFound: 'Regel niet gevonden', create: 'Automatiseringsregel maken', update: '{{name}} bijwerken', recipientsRequired: 'Selecteer minstens één gebruiker of rol', messageRequired: 'Bericht is verplicht voor bericht verzenden', runSuccess: '{{delivered}} bezorgd, {{skipped}} overgeslagen', actions: { send_sales_snapshot: 'Verkoopoverzicht verzenden', send_message: 'Bericht verzenden' }, channelOptions: { in_app: 'In-app', email: 'E-mail' }, days: { mon: 'Maandag', tue: 'Dinsdag', wed: 'Woensdag', thu: 'Donderdag', fri: 'Vrijdag', sat: 'Zaterdag', sun: 'Zondag' } },
    'pt-br': { entity: 'Regra de automação', trigger: 'Gatilho', scheduleTime: 'Horário', scheduleDays: 'Dias', action: 'Ação', channels: 'Canais', recipientUsers: 'Usuários destinatários', recipientRoles: 'Funções destinatárias', message: 'Mensagem', runNow: 'Executar agora', running: 'Executando regra…', notFound: 'Regra não encontrada', create: 'Criar regra de automação', update: 'Atualizar {{name}}', recipientsRequired: 'Selecione pelo menos um usuário ou função', messageRequired: 'A mensagem é obrigatória para enviar mensagem', runSuccess: '{{delivered}} entregues, {{skipped}} ignorados', actions: { send_sales_snapshot: 'Enviar resumo de vendas', send_message: 'Enviar mensagem' }, channelOptions: { in_app: 'No app', email: 'E-mail' }, days: { mon: 'Segunda', tue: 'Terça', wed: 'Quarta', thu: 'Quinta', fri: 'Sexta', sat: 'Sábado', sun: 'Domingo' } },
    ru: { entity: 'Правило автоматизации', trigger: 'Триггер', scheduleTime: 'Время', scheduleDays: 'Дни', action: 'Действие', channels: 'Каналы', recipientUsers: 'Получатели', recipientRoles: 'Роли получателей', message: 'Сообщение', runNow: 'Запустить сейчас', running: 'Правило выполняется…', notFound: 'Правило не найдено', create: 'Создать правило автоматизации', update: 'Обновить {{name}}', recipientsRequired: 'Выберите хотя бы одного пользователя или роль', messageRequired: 'Сообщение обязательно для отправки сообщения', runSuccess: 'Доставлено {{delivered}}, пропущено {{skipped}}', actions: { send_sales_snapshot: 'Отправить снимок продаж', send_message: 'Отправить сообщение' }, channelOptions: { in_app: 'В приложении', email: 'Эл. почта' }, days: { mon: 'Понедельник', tue: 'Вторник', wed: 'Среда', thu: 'Четверг', fri: 'Пятница', sat: 'Суббота', sun: 'Воскресенье' } },
    ar: { entity: 'قاعدة أتمتة', trigger: 'المشغّل', scheduleTime: 'الوقت', scheduleDays: 'الأيام', action: 'الإجراء', channels: 'القنوات', recipientUsers: 'المستخدمون المستلمون', recipientRoles: 'الأدوار المستلمة', message: 'الرسالة', runNow: 'تشغيل الآن', running: 'جارٍ تشغيل القاعدة…', notFound: 'القاعدة غير موجودة', create: 'إنشاء قاعدة أتمتة', update: 'تحديث {{name}}', recipientsRequired: 'اختر مستخدمًا أو دورًا واحدًا على الأقل', messageRequired: 'الرسالة مطلوبة لإرسال رسالة', runSuccess: 'تم التسليم {{delivered}}، تم التخطي {{skipped}}', actions: { send_sales_snapshot: 'إرسال لقطة المبيعات', send_message: 'إرسال رسالة' }, channelOptions: { in_app: 'داخل التطبيق', email: 'البريد الإلكتروني' }, days: { mon: 'الاثنين', tue: 'الثلاثاء', wed: 'الأربعاء', thu: 'الخميس', fri: 'الجمعة', sat: 'السبت', sun: 'الأحد' } },
  };
  return map[lang];
}

function permsFor(lang) {
  if (lang === 'en') return T.en.perms;
  const labels = {
    tr: ['Otomasyon kuralları', 'Otomasyon kuralı oluştur', 'Otomasyon kuralı güncelle', 'Otomasyon kuralı sil', 'Otomasyon kuralı çalıştır'],
    de: ['Automatisierungsregeln', 'Automatisierungsregeln erstellen', 'Automatisierungsregeln aktualisieren', 'Automatisierungsregeln löschen', 'Automatisierungsregeln ausführen'],
    es: ['Reglas de automatización', 'Crear reglas de automatización', 'Actualizar reglas de automatización', 'Eliminar reglas de automatización', 'Ejecutar reglas de automatización'],
    fr: ['Règles d’automatisation', 'Créer des règles d’automatisation', 'Mettre à jour les règles d’automatisation', 'Supprimer des règles d’automatisation', 'Exécuter des règles d’automatisation'],
    it: ['Regole di automazione', 'Crea regole di automazione', 'Aggiorna regole di automazione', 'Elimina regole di automazione', 'Esegui regole di automazione'],
    nl: ['Automatiseringsregels', 'Automatiseringsregels maken', 'Automatiseringsregels bijwerken', 'Automatiseringsregels verwijderen', 'Automatiseringsregels uitvoeren'],
    'pt-br': ['Regras de automação', 'Criar regras de automação', 'Atualizar regras de automação', 'Excluir regras de automação', 'Executar regras de automação'],
    ru: ['Правила автоматизации', 'Создавать правила автоматизации', 'Обновлять правила автоматизации', 'Удалять правила автоматизации', 'Запускать правила автоматизации'],
    ar: ['قواعد الأتمتة', 'إنشاء قواعد الأتمتة', 'تحديث قواعد الأتمتة', 'حذف قواعد الأتمتة', 'تشغيل قواعد الأتمتة'],
  }[lang];
  return {
    'admin.automation_rules': labels[0],
    'admin.automation_rules.create': labels[1],
    'admin.automation_rules.update': labels[2],
    'admin.automation_rules.delete': labels[3],
    'admin.automation_rules.run': labels[4],
  };
}

function load(lang, file) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'src/locales', lang, file), 'utf8'));
}
function save(lang, file, data) {
  fs.writeFileSync(path.join(ROOT, 'src/locales', lang, file), `${JSON.stringify(data, null, 2)}\n`);
}

for (const lang of LOCALES) {
  const pack = lang === 'en' ? T.en : { ...copies[lang], inbox: inboxI18n[lang], smtp: smtpI18n[lang], rules: rulesFor(lang), perms: permsFor(lang) };
  const admin = load(lang, 'admin.json');
  admin.tabs.automationRules = pack.automationRulesTab;
  admin.columns.email = pack.email;
  admin.columns.phone = pack.phone;
  admin.columns.whatsapp = pack.whatsapp;
  admin.buttons.automationRule = pack.button;
  admin.delete.automationRule = pack.del;
  admin.automationRules = pack.rules;
  Object.assign(admin.accessRules.permissions, pack.perms);
  save(lang, 'admin.json', admin);

  const common = load(lang, 'common.json');
  common.inbox = pack.inbox;
  save(lang, 'common.json', common);

  const integrations = load(lang, 'integrations.json');
  integrations.smtp = pack.smtp;
  save(lang, 'integrations.json', integrations);
}

console.log('patched locales', LOCALES.join(', '));
