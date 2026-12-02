# TypeScript

基礎須知：

1. 建議不管是用 class 或是 interface，開頭都要大寫
   例如：

```typescript
class Animal {}
interface Animal {}
```

2. 用 ts 做 class 的話，匯出時建議寫 `export`，

匯出.ts 檔案：

```typescript
export class Animal {}
```

引入.ts 檔案：

```typescript
import { Animal } from "./animal";
```

當然你為了要在框架裡看起來統一，也可以這樣寫：

匯出.ts 檔案：

```typescript
// myModule.ts
export default {
  greet(name: string) {
    console.log(`Hello, ${name}`);
  },
  farewell(name: string) {
    console.log(`Goodbye, ${name}`);
  },
  version: '1.0',
  class Animal {
    name: string;
    age: number;
  }
};
```

引入.ts 檔案：

```typescript
import myModule from "./myModule";

const animal = new myModule.Animal("Dog");
myModule.greet("John");
myModule.farewell("John");
```

這樣要一直打 `myModule.Animal` 很麻煩，到時又解構的話又多此一舉。

## 目錄

<!-- note-cards BEGIN（scripts/note-cards.mjs 產生，不要手改區塊內） -->
<div class="post-cards">
<PostCard href="/pages/studyNotes/contents/typeScript/contents/01-basic.md" title="Day1-TypeScript 示範基礎使用" date="2024-12-30" summary="這是第一天，上的課，大概讓你知道 TypeScript 是什麼，以及怎麼使用。" cover="/img/covers/typescript.jpg" />
<PostCard href="/pages/studyNotes/contents/typeScript/contents/02-type.md" title="Day2-Type" date="2025-03-16" summary="型別分成兩種：" cover="/img/covers/typescript.jpg" />
<PostCard href="/pages/studyNotes/contents/typeScript/contents/03-interface.md" title="Day3-Interface" date="2025-03-20" summary="Interface 在 TypeScript 中就像是在描述「某個東西應該要有什麼樣的形狀（屬性結構）」的規定書。" cover="/img/covers/typescript.jpg" />
<PostCard href="/pages/studyNotes/contents/typeScript/contents/04-class.md" title="Day4-Class" date="2025-03-22" summary="在這邊示範了類別的定義，基礎的使用，以及類別的實例化。" cover="/img/covers/typescript.jpg" />
<PostCard href="/pages/studyNotes/contents/typeScript/contents/05-implements.md" title="Day5-Implements" date="2024-12-30" summary="意思是，interface 只會事先定義類別所有可能會擁有的方法和屬性型別(即 class 表面上應該長什麼樣子)，" cover="/img/covers/typescript.jpg" />
</div>
<!-- note-cards END -->
