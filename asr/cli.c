/* TinyASR CLI: 16 kHz mono f32le PCM on stdin or --pcm file, transcript on stdout. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "tinyasr.h"
#include "tinylid.h"

static char *read_file(const char *path, size_t *len_out) {
  FILE *f = fopen(path, "rb");
  if (!f) return NULL;
  if (fseek(f, 0, SEEK_END) != 0) { fclose(f); return NULL; }
  long n = ftell(f);
  if (n < 0) { fclose(f); return NULL; }
  rewind(f);
  char *buf = (char *)malloc((size_t)n);
  if (!buf) { fclose(f); return NULL; }
  if (fread(buf, 1, (size_t)n, f) != (size_t)n) { free(buf); fclose(f); return NULL; }
  fclose(f);
  *len_out = (size_t)n;
  return buf;
}

static const char *model_for_lang(const char *lang) {
  if (!lang) return "en-ru-uk.tzf";
  if (!strcmp(lang, "es") || !strcmp(lang, "it") || !strcmp(lang, "pt")) return "en-es-it-pt.tzf";
  if (!strcmp(lang, "fr") || !strcmp(lang, "de")) return "fr-de.tzf";
  if (!strcmp(lang, "nl")) return "nl-sv-no-da-is-af.tzf";
  if (!strcmp(lang, "ar")) return "ar.tzf";
  if (!strcmp(lang, "tr")) return "tr-az.tzf";
  if (!strcmp(lang, "hi") || !strcmp(lang, "mr") || !strcmp(lang, "ur")) return "hi-mr-ur.tzf";
  return "en-ru-uk.tzf";
}

static void append_words(char **out, size_t *cap, size_t *len, const char *json) {
  const char *p = json;
  while ((p = strstr(p, "\"text\""))) {
    p = strchr(p, ':');
    if (!p) break;
    p++;
    while (*p == ' ') p++;
    if (*p != '"') continue;
    p++;
    char word[512];
    size_t w = 0;
    while (*p && *p != '"' && w + 1 < sizeof word) {
      if (*p == '\\' && p[1]) p++;
      word[w++] = *p++;
    }
    word[w] = 0;
    if (*p == '"') p++;
    if (!word[0] || !strcmp(word, "\\n") || !strcmp(word, "\n")) continue;
    size_t need = *len + w + 2;
    if (need > *cap) {
      *cap = need * 2;
      *out = (char *)realloc(*out, *cap);
    }
    if (*len) (*out)[(*len)++] = ' ';
    memcpy(*out + *len, word, w);
    *len += w;
    (*out)[*len] = 0;
  }
}

int main(int argc, char **argv) {
  const char *models_dir = getenv("TINYASR_MODELS") ? getenv("TINYASR_MODELS") : "/models";
  const char *lang = getenv("TINYASR_LANG") ? getenv("TINYASR_LANG") : "en";
  const char *pcm_path = NULL;
  for (int i = 1; i < argc; i++) {
    if (!strcmp(argv[i], "--lang") && i + 1 < argc) lang = argv[++i];
    else if (!strcmp(argv[i], "--pcm") && i + 1 < argc) pcm_path = argv[++i];
    else if (!strcmp(argv[i], "--models") && i + 1 < argc) models_dir = argv[++i];
  }

  char vad_path[512], lid_path[512], model_path[512];
  snprintf(vad_path, sizeof vad_path, "%s/silero_vad.onnx", models_dir);
  snprintf(lid_path, sizeof lid_path, "%s/tinylid.bin", models_dir);

  size_t pcm_len = 0;
  char *pcm_bytes = pcm_path ? read_file(pcm_path, &pcm_len) : NULL;
  if (!pcm_path) {
    size_t cap = 1 << 20;
    pcm_bytes = (char *)malloc(cap);
    pcm_len = 0;
    size_t n;
    while ((n = fread(pcm_bytes + pcm_len, 1, cap - pcm_len, stdin)) > 0) {
      pcm_len += n;
      if (pcm_len == cap) {
        cap *= 2;
        pcm_bytes = (char *)realloc(pcm_bytes, cap);
      }
    }
  }
  if (!pcm_bytes || pcm_len < sizeof(float) * 1600) {
    fprintf(stderr, "audio too short\n");
    return 2;
  }
  size_t samples = pcm_len / sizeof(float);
  float *pcm = (float *)pcm_bytes;

  char chosen[32];
  strncpy(chosen, lang, sizeof chosen - 1);
  chosen[sizeof chosen - 1] = 0;
  if (!strcmp(lang, "auto") || !lang[0]) {
    size_t lid_len = 0, vad_len = 0;
    char *lid_bytes = read_file(lid_path, &lid_len);
    char *vad_bytes = read_file(vad_path, &vad_len);
    strncpy(chosen, "en", sizeof chosen);
    if (lid_bytes) {
      TinylidModel *lid = tinylid_load((const uint8_t *)lid_bytes, lid_len);
      if (lid && vad_bytes) tinylid_set_vad(lid, (const uint8_t *)vad_bytes, vad_len);
      float p = 0;
      /* Hindi and Urdu sound alike; this restaurant writes Urdu, so keep hi out of auto-detect. */
      if (lid && tinylid_detect(lid, pcm, samples, "en,ur,es,fr,de,nl,it,pt,tr,ru,ar", chosen, sizeof chosen, &p) != 1) {
        strncpy(chosen, "en", sizeof chosen);
      }
      if (lid) tinylid_free(lid);
    }
    free(lid_bytes);
    free(vad_bytes);
  }

  snprintf(model_path, sizeof model_path, "%s/%s", models_dir, model_for_lang(chosen));
  char err[512];
  tinyasr_models *m = tinyasr_load_file(model_path, vad_path, err, sizeof err);
  if (!m) {
    fprintf(stderr, "%s\n", err);
    return 3;
  }
  tinyasr_set_threads(m, 2);
  tinyasr_file *f = tinyasr_file_new(m, chosen, 0, err, sizeof err);
  if (!f) {
    fprintf(stderr, "%s\n", err);
    tinyasr_free(m);
    return 4;
  }

  char *text = (char *)calloc(1, 1);
  size_t cap = 1, len = 0;
  size_t off = 0;
  while (off < samples) {
    size_t chunk = samples - off > 16000 ? 16000 : samples - off;
    tinyasr_file_push(f, pcm + off, chunk);
    const char *words;
    while ((words = tinyasr_file_next(f))) append_words(&text, &cap, &len, words);
    off += chunk;
  }
  tinyasr_file_finish(f);
  const char *words;
  while ((words = tinyasr_file_next(f))) append_words(&text, &cap, &len, words);
  printf("%s\n", text ? text : "");
  free(text);
  tinyasr_file_free(f);
  tinyasr_free(m);
  free(pcm_bytes);
  return 0;
}
