# 끄투3 헬퍼 - 끄투3(끄투온라인) 끝말잇기 단어 추천 확장 프로그램
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Chrome Extension](https://img.shields.io/badge/Chrome-Extension_MV3-4285F4?style=flat&logo=googlechrome&logoColor=white)
![GitHub code size in bytes](https://img.shields.io/github/languages/code-size/webdevgreat/kkutu3-helper)
![GitHub repo size](https://img.shields.io/github/repo-size/webdevgreat/kkutu3-helper)

끄투온라인 (일명 끄투3)에서 지금 제시어로 시작하는 단어를 크롬 오른쪽 **사이드 패널**에 띄워 주는 확장 프로그램입니다.

> 학습·교육용으로 만든 것이며, 사용으로 생기는 계정 제재·불이익 등 어떤 손해에도 제작자는 책임지지 않습니다.
> 게임 화면을 읽기만 하고 대신 입력하지 않으며, 단어 파일과 분류 결과는 내 브라우저에만 저장됩니다. 동의하지 않으면 사용하지 마세요.

![끝말잇기 예시와 추천 패널](2-layout.png?v=0.2.0)

## 다운로드 / 설치 방법

* [**여기**](https://github.com/webdevgreat/kkutu3-helper/releases/latest/download/kkutu3-helper.zip)를 눌러 `kkutu3-helper.zip`을 내려받고 압축을 풉니다. (오른쪽 **Releases**에서도 받을 수 있습니다)
* 크롬 주소창에 `chrome://extensions`를 엽니다.
  * 오른쪽 위 **개발자 모드**를 켜고, 왼쪽 위 **압축해제된 확장 프로그램 로드**를 눌러 압축을 푼 `kkutu3-helper` 폴더를 고릅니다.
* 툴바의 퍼즐 조각 아이콘에서 **끄투3 헬퍼**를 고정해 두고, 아이콘을 누르면 패널이 열립니다.

![개발자 모드 켜기와 압축해제된 확장 프로그램 로드](1-install.png?v=0.2.0)

## 지원 기능

* 제시어에 맞는 단어 자동 추천
  * 게임 화면의 제시어를 읽어 그 글자로 시작하는 단어를 바로 보여 줌
* 사용된 단어 자동 제외
  * ⟲ 버튼으로 이번 라운드에 쓴 단어 보기 (높이 조절 가능)
* 단어 파일 직접 불러오기
  * 한 번 고르면 분류해서 저장, 다음부터는 바로 사용
* 글자 크기 조절 (옵션)

## 단어 파일

단어 파일은 들어 있지 않으니 직접 준비해야 합니다.

* UTF-8 텍스트 파일(`.txt`), 한 줄에 한 단어 (띄어쓰기로 구분해도 됨)
* 한글 2글자 이상만 받고, 숫자·영어·특수문자가 섞인 줄은 건너뜀
* 메모장에서 **다른 이름으로 저장** → 인코딩 **UTF-8**로 저장하면 됨

```
사과
과자
자동차
차례
```

패널을 처음 열면 **단어 파일 선택** 버튼이 뜹니다. 나중에 바꾸려면 확장 아이콘 오른쪽 클릭 → **옵션** → **다른 파일 선택**.

## 단어 유형

| 유형 | 점 색 | 뜻 |
|---|---|---|
| 공격 | 파랑 | 상대를 지는 글자로 몰아넣는 단어 |
| 루트 | 초록 | 승패가 안 정해진 글자를 넘기는 단어 (강한 연결: 넘긴 글자에서 다시 돌아올 수 있음) |
| 돌림 | 회색 | 서로 주고받을 수 있어 승패에 영향이 없는 단어 쌍 |
| 방어 | 빨강 | 지는 글자를 받았을 때 오래 버티는 단어 |
| 공뤁 | 초록 | 이길 수 있는데 루트 글자를 넘기는 단어 |
| 양보 | 빨강 | 상대에게 이기는 글자를 넘겨주는 단어 |


## 지원되는 사이트

* [끄투3 / 끄투온라인](https://kkutu.kr/)
* 게임 모드: 끝말잇기

## 실행 모습

### 처음 연 패널

![처음 연 패널](3-first.png?v=0.2.0)

### 게임 중

![게임 중 패널과 사용된 단어 칸](4-game.png?v=0.2.0)

### 옵션

![옵션 화면](5-options.png?v=0.2.0)

## 출처

* 단어 유형과 승패 분류 방식, 유형별 묶음, 줄 표시는 [끝말잇기 엔진](https://engine.ikki.app)(구 끄글)을 따랐습니다.
* 음절 분류 코드는 [가가끄글](https://github.com/tingtingplanet/gagageul)(tingtingplanet)을 참고했습니다.

