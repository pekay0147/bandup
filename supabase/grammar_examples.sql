-- Test branch. Install only on an isolated project until deployment is approved.
-- This table contains only authored examples. A student request never inserts or edits rows.
begin;
create table if not exists public.bu_grammar_examples (
  id text primary key,
  sentence text not null unique check (length(sentence) between 1 and 300),
  analysis jsonb not null check (jsonb_typeof(analysis) = 'object' and analysis ? 'chunks'),
  published boolean not null default true
);
alter table public.bu_grammar_examples enable row level security;
revoke all on public.bu_grammar_examples from public, anon, authenticated, service_role;
grant select on public.bu_grammar_examples to service_role;
-- Re-running seeds will not overwrite corrections in the dashboard.
insert into public.bu_grammar_examples (id, sentence, analysis)
select key, value->>'sentence', value->'analysis'
from jsonb_each($examples$
{
  "relative": {
    "sentence": "The book that I bought yesterday was very interesting.",
    "analysis": {
      "ko": "내가 어제 산 책은 정말 재미있었어요.",
      "fix": null,
      "chunks": [
        {
          "text": "The book that I bought yesterday",
          "role": "S",
          "ko": "내가 어제 산 책은",
          "phrase_ko": "명사구",
          "parts": [
            {
              "n": 2,
              "phrase_ko": "명사구",
              "func_ko": "핵심 명사구",
              "ko": "그 책"
            },
            {
              "n": 4,
              "phrase_ko": "관계절",
              "func_ko": "명사 수식",
              "ko": "내가 어제 산"
            }
          ],
          "words": [
            {
              "w": "The",
              "ko": "그",
              "pos_ko": "관사",
              "head": false,
              "note": "어떤 책인지 한정해요"
            },
            {
              "w": "book",
              "ko": "책",
              "pos_ko": "명사",
              "head": true,
              "note": "주어의 중심 명사예요"
            },
            {
              "w": "that",
              "ko": "그 책을",
              "pos_ko": "관계대명사",
              "head": false,
              "note": "bought의 목적어인 관계대명사예요"
            },
            {
              "w": "I",
              "ko": "내가",
              "pos_ko": "대명사",
              "head": false,
              "note": "관계절 안에서 주어예요"
            },
            {
              "w": "bought",
              "ko": "산",
              "pos_ko": "동사",
              "head": false,
              "note": "관계절의 동사로 buy의 과거형이에요"
            },
            {
              "w": "yesterday",
              "ko": "어제",
              "pos_ko": "부사",
              "head": false,
              "note": "책을 산 때를 알려 줘요"
            }
          ]
        },
        {
          "text": "was",
          "role": "V",
          "ko": "~였어요",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "was",
              "ko": "~였다",
              "pos_ko": "동사",
              "head": true,
              "note": "주어와 주격 보어를 연결해요"
            }
          ]
        },
        {
          "text": "very interesting",
          "role": "C",
          "ko": "정말 재미있는",
          "phrase_ko": "형용사구",
          "parts": [],
          "words": [
            {
              "w": "very",
              "ko": "정말",
              "pos_ko": "부사",
              "head": false,
              "note": "재미있는 정도를 나타내요"
            },
            {
              "w": "interesting",
              "ko": "재미있는",
              "pos_ko": "형용사",
              "head": true,
              "note": "주어인 책의 특성을 설명해요"
            }
          ]
        }
      ]
    }
  },
  "content": {
    "sentence": "I know that she left.",
    "analysis": {
      "ko": "나는 그 아이가 떠났다는 걸 알아요.",
      "fix": null,
      "chunks": [
        {
          "text": "I",
          "role": "S",
          "ko": "나는",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "I",
              "ko": "나는",
              "pos_ko": "대명사",
              "head": true,
              "note": "알고 있는 사람이에요"
            }
          ]
        },
        {
          "text": "know",
          "role": "V",
          "ko": "알아요",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "know",
              "ko": "알다",
              "pos_ko": "동사",
              "head": true,
              "note": "뒤의 명사절을 목적어로 받아요"
            }
          ]
        },
        {
          "text": "that she left",
          "role": "O",
          "ko": "그 아이가 떠났다는 것을",
          "phrase_ko": "명사절",
          "parts": [
            {
              "n": 1,
              "phrase_ko": "한 단어",
              "func_ko": "절을 이끄는 말",
              "ko": "~라는"
            },
            {
              "n": 2,
              "phrase_ko": "명사절",
              "func_ko": "절의 주어와 동사",
              "ko": "그 아이가 떠났다"
            }
          ],
          "words": [
            {
              "w": "that",
              "ko": "~라는",
              "pos_ko": "접속사",
              "head": false,
              "note": "목적어인 명사절을 이끌어요"
            },
            {
              "w": "she",
              "ko": "그 아이가",
              "pos_ko": "대명사",
              "head": false,
              "note": "명사절 안에서 주어예요"
            },
            {
              "w": "left",
              "ko": "떠났다",
              "pos_ko": "동사",
              "head": true,
              "note": "명사절의 동사로 leave의 과거형이에요"
            }
          ]
        }
      ]
    }
  },
  "double": {
    "sentence": "The young teacher gave her students a difficult test yesterday.",
    "analysis": {
      "ko": "그 젊은 선생님은 어제 학생들에게 어려운 시험을 냈어요.",
      "fix": null,
      "chunks": [
        {
          "text": "The young teacher",
          "role": "S",
          "ko": "그 젊은 선생님은",
          "phrase_ko": "명사구",
          "parts": [],
          "words": [
            {
              "w": "The",
              "ko": "그",
              "pos_ko": "관사",
              "head": false,
              "note": "특정 선생님을 가리켜요"
            },
            {
              "w": "young",
              "ko": "젊은",
              "pos_ko": "형용사",
              "head": false,
              "note": "teacher를 꾸며요"
            },
            {
              "w": "teacher",
              "ko": "선생님",
              "pos_ko": "명사",
              "head": true,
              "note": "주어의 중심 명사예요"
            }
          ]
        },
        {
          "text": "gave",
          "role": "V",
          "ko": "냈어요",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "gave",
              "ko": "주었다",
              "pos_ko": "동사",
              "head": true,
              "note": "give의 과거형으로 목적어가 두 개예요"
            }
          ]
        },
        {
          "text": "her students",
          "role": "IO",
          "ko": "자기 학생들에게",
          "phrase_ko": "명사구",
          "parts": [],
          "words": [
            {
              "w": "her",
              "ko": "그녀의",
              "pos_ko": "소유한정사",
              "head": false,
              "note": "누구의 학생인지 알려 줘요"
            },
            {
              "w": "students",
              "ko": "학생들",
              "pos_ko": "명사",
              "head": true,
              "note": "시험을 받은 사람들이에요"
            }
          ]
        },
        {
          "text": "a difficult test",
          "role": "DO",
          "ko": "어려운 시험을",
          "phrase_ko": "명사구",
          "parts": [],
          "words": [
            {
              "w": "a",
              "ko": "하나의",
              "pos_ko": "관사",
              "head": false,
              "note": "시험 하나를 가리켜요"
            },
            {
              "w": "difficult",
              "ko": "어려운",
              "pos_ko": "형용사",
              "head": false,
              "note": "test를 꾸며요"
            },
            {
              "w": "test",
              "ko": "시험",
              "pos_ko": "명사",
              "head": true,
              "note": "무엇을 주었는지 알려 줘요"
            }
          ]
        },
        {
          "text": "yesterday",
          "role": "M",
          "ko": "어제",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "yesterday",
              "ko": "어제",
              "pos_ko": "부사",
              "head": true,
              "note": "시험을 낸 때를 알려 줘요"
            }
          ]
        }
      ]
    }
  },
  "object": {
    "sentence": "They elected me team captain.",
    "analysis": {
      "ko": "그들은 나를 팀 주장으로 뽑았어요.",
      "fix": null,
      "chunks": [
        {
          "text": "They",
          "role": "S",
          "ko": "그들은",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "They",
              "ko": "그들은",
              "pos_ko": "대명사",
              "head": true,
              "note": "뽑은 사람들이에요"
            }
          ]
        },
        {
          "text": "elected",
          "role": "V",
          "ko": "뽑았어요",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "elected",
              "ko": "선출했다",
              "pos_ko": "동사",
              "head": true,
              "note": "목적어와 그 역할을 이어 줘요"
            }
          ]
        },
        {
          "text": "me",
          "role": "O",
          "ko": "나를",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "me",
              "ko": "나를",
              "pos_ko": "대명사",
              "head": true,
              "note": "뽑힌 사람이에요"
            }
          ]
        },
        {
          "text": "team captain",
          "role": "OC",
          "ko": "팀 주장으로",
          "phrase_ko": "명사구",
          "parts": [],
          "words": [
            {
              "w": "team",
              "ko": "팀",
              "pos_ko": "명사",
              "head": false,
              "note": "captain의 범위를 한정해요"
            },
            {
              "w": "captain",
              "ko": "주장",
              "pos_ko": "명사",
              "head": true,
              "note": "목적어 me가 맡게 된 역할이에요"
            }
          ]
        }
      ]
    }
  },
  "gerund": {
    "sentence": "Reading books every day improves concentration.",
    "analysis": {
      "ko": "매일 책을 읽으면 집중력이 좋아져요.",
      "fix": null,
      "chunks": [
        {
          "text": "Reading books every day",
          "role": "S",
          "ko": "매일 책을 읽는 것은",
          "phrase_ko": "동명사구",
          "parts": [
            {
              "n": 2,
              "phrase_ko": "동명사구",
              "func_ko": "핵심 동명사구",
              "ko": "책을 읽는 것"
            },
            {
              "n": 2,
              "phrase_ko": "명사구",
              "func_ko": "시간 수식",
              "ko": "매일"
            }
          ],
          "words": [
            {
              "w": "Reading",
              "ko": "읽는 것",
              "pos_ko": "동명사",
              "head": true,
              "note": "동명사구 전체가 문장의 주어예요"
            },
            {
              "w": "books",
              "ko": "책을",
              "pos_ko": "명사",
              "head": false,
              "note": "동명사 Reading의 목적어예요"
            },
            {
              "w": "every",
              "ko": "매",
              "pos_ko": "한정사",
              "head": false,
              "note": "day를 한정해요"
            },
            {
              "w": "day",
              "ko": "날",
              "pos_ko": "명사",
              "head": false,
              "note": "every day는 빈도를 나타내요"
            }
          ]
        },
        {
          "text": "improves",
          "role": "V",
          "ko": "높여 줘요",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "improves",
              "ko": "높인다",
              "pos_ko": "동사",
              "head": true,
              "note": "동명사구 주어를 단수로 받아요"
            }
          ]
        },
        {
          "text": "concentration",
          "role": "O",
          "ko": "집중력을",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "concentration",
              "ko": "집중력",
              "pos_ko": "명사",
              "head": true,
              "note": "무엇을 높이는지 알려 줘요"
            }
          ]
        }
      ]
    }
  },
  "inversion": {
    "sentence": "Did you finish the report?",
    "analysis": {
      "ko": "너는 보고서를 끝냈니?",
      "fix": null,
      "chunks": [
        {
          "text": "Did",
          "role": "V",
          "ko": "~했니",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "Did",
              "ko": "~했니",
              "pos_ko": "조동사",
              "head": true,
              "note": "의문문이라 주어 앞에 나온 조동사예요"
            }
          ]
        },
        {
          "text": "you",
          "role": "S",
          "ko": "너는",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "you",
              "ko": "너는",
              "pos_ko": "대명사",
              "head": true,
              "note": "보고서를 마치는 사람이에요"
            }
          ]
        },
        {
          "text": "finish",
          "role": "V",
          "ko": "끝내다",
          "phrase_ko": "한 단어",
          "parts": [],
          "words": [
            {
              "w": "finish",
              "ko": "끝내다",
              "pos_ko": "동사",
              "head": true,
              "note": "앞에 Did가 있어서 원형을 써요"
            }
          ]
        },
        {
          "text": "the report",
          "role": "O",
          "ko": "보고서를",
          "phrase_ko": "명사구",
          "parts": [],
          "words": [
            {
              "w": "the",
              "ko": "그",
              "pos_ko": "관사",
              "head": false,
              "note": "어떤 보고서인지 한정해요"
            },
            {
              "w": "report",
              "ko": "보고서",
              "pos_ko": "명사",
              "head": true,
              "note": "finish의 목적어예요"
            }
          ]
        }
      ]
    }
  }
}
$examples$::jsonb)
on conflict (id) do nothing;
commit;
