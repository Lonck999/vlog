# 學習進度：

- **Vue** > **VueRouter** > **Axios** > **Vuex** > **Pinia** > **Vite** > **Nuxt** > **VueQuery** > **Vitest**

### 目錄：

<!-- note-cards BEGIN（scripts/note-cards.mjs 產生，不要手改區塊內） -->
<div class="post-cards">
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/01-v-bind.md" title="01-v-bind" date="2025-03-11" summary="v-bind這指令主要是可以傳遞，是可以動態傳遞定義好的變數，值可以是字串、數字、布林值，最常使用在傳遞網址、圖片位置等等...... 我們來看一個範例" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/02-v-cloak.md" title="02-v-cloak" date="2024-12-30" summary="v-cloak算是一個時代性的指令，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/03-v-for.md" title="03-v-for" date="2024-12-30" summary="v-for 是 Vue 中用來重複渲染清單(陣列)或物件裡的資料的一個指令。" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/04-v-html.md" title="04-v-html" date="2024-12-30" summary="v-html的特性就是可以，讓文串中帶有 HTML 元素的文字轉化為動態真實的 HTML 的元素，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/05-v-if.md" title="05-v-if" date="2024-12-30" summary="v-if也是一個常見的指令，他的用法其實也就是 js 的 if...else...一樣，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/07-v-model.md" title="07-v-model" date="2024-12-30" summary="v-model是一種很常在選項、表單間常看到的一種指令，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/08-v-on.md" title="08-v-on" date="2024-12-30" summary="在 Vue 的世界中，要對要對 DOM 加入事件的話，會使用v-on來作為加入事件的指令，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/09-v-once.md" title="09-v-once" date="2024-12-30" summary="v-once 是 Vue 的一個指令，用於指示 Vue 不要動態渲染元素或組件。" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/10-v-show.md" title="10-v-show" date="2024-12-30" summary="v-show的使用場景跟v-if有點像，你可能會想說那這樣要他幹嘛？" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/11-v-slot.md" title="11-v-slot" date="2024-12-30" summary="我們前面介紹了幾個父傳子、子傳父的用法，都是在傳遞資料，你說有沒有那種可以傳遞元件的用法，v-slot 就是這樣的用法。" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/12-v-text.md" title="12-v-text" date="2024-12-30" summary="v-text 是 Vue 的指令，他就沒有什麼好說的，就是用來設定元素的文字內容。" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/13-computed.md" title="13-computed" date="2024-12-30" summary="computed(計算屬性)與methods(方法)相似，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/14-methods.md" title="14-methods" date="2024-12-30" summary="methods 是 Vue 中用於定義實例方法的選項。它允許你在 Vue 實例中定義可重用的函數，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/15-watch.md" title="15-watch" date="2024-12-30" summary="在 vue 中的watch是個非常有用的的功能，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/16-lifecycleHooks.md" title="16-lifecycleHooks" date="2024-12-30" summary="生命週期鉤子，是 Vue 提供的一些鉤子，可以在不同的生命週期中執行一些操作，他的鉤子名稱都是以 on 開頭，例如 onMounted、onUnmounted …" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/17-reviewingTheFiles.md" title="17-reviewingTheFiles" date="2025-01-02" summary="最上面的兩個 .vscode nodemodules 一個是在 macOS 的開發工具，在 macOS 創建專案就會有，一個是 node.js 的第三方套件，我…" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/18-props.md" title="18-props" date="2025-01-03" summary="props 是父組件傳遞給子組件的數據，子組件使用 props 接收的一種工具，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/19-emit.md" title="19-emit" date="2025-01-03" summary="emit 是 Vue 中用來觸發事件的函數。用來通知父元件，子元件發生了某些事情。就是事件的子傳父。" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/20-callBack.md" title="20-callBack" date="2025-01-05" summary="你可能會好奇，props 可不可以也傳事件？" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/21-component.md" title="21-component" date="2025-01-06" summary="元件是 Vue 中非常重要的概念，可以讓我們把頁面拆分成更小的部分，並且重複使用。 component 還有一個 is 屬性，可以動態的指定要顯示的元件。" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/22-transitions.md" title="22-transitions" date="2024-12-30" summary="在 Vue 中，過渡效果可以通過使用 &lt;dd&gt; 元件來實現過渡。" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/23-attrs.md" title="23-attrs" date="2025-01-17" summary="在 Vue.js 中，$attrs 的傳遞方式其實也很像一層傳一層從父層傳到子層再傳到孫層，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/24-refs.md" title="24-refs" date="2024-12-30" summary="在 Vue.js 中，$refs 是一個非常有用的指令，它可以用來訪問 DOM 元素或組件實例，就簡單來說，他的作用很像 HTML 的 ID，當然也有其他功能，…" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/25-自定義指令.md" title="25-自定義指令" date="2025-03-10" summary="在 Vue.js 中，大家都知道 v 指令，例如大家很常用的 v-bind、v-for，好用歸好用但就固定那幾個，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/26-Provide&amp;Inject.md" title="26-provide&amp;inject" date="2025-03-11" summary="在 Vue 中，我們可以使用 provide 和 inject 來實現跨元件的數據傳遞。" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/27-expose.md" title="27-expose" date="2024-12-30" summary="其實就是一種子傳父的方式，在子層用 expose 暴露出去，父層用 ref 接收。" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/28-teleport.md" title="28-teleport" date="2024-12-30" summary="這是一個 vue3 才有的功能，簡單來說就是把元件渲染到你指定的地方裡面，" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/29-nextTick.md" title="29-nextTick" date="2025-03-14" summary="為什麼會有 nextTick 這個方法？" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/30-asyncComponents.md" title="30-asyncComponents" date="2024-12-30" summary="非同步元件就是當你進入到這個頁面時，有些元件不需要你馬上載入，可以等到你需要的時候再載入。" cover="/img/covers/vue.jpg" />
<PostCard href="/pages/studyNotes/contents/vue/Vue/course/31-defineModel.md" title="31-defineModel" date="2025-03-19" summary="在 defineModel 還沒有出來前，我們為了要實現父子元件間的雙向綁定，需要透過 props 和 emit 來實現。" cover="/img/covers/vue.jpg" />
</div>
<!-- note-cards END -->

還沒寫：06-v-memo
