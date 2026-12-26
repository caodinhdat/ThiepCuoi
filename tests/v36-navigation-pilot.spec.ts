import {test,expect} from "@playwright/test";
test.setTimeout(90000);
test("unsaved owner edit should survive browser back cancellation",async({page})=>{
 await page.goto("/studio");await page.getByLabel("Mã truy cập").fill("c".repeat(43));await page.getByRole("button",{name:"Đăng nhập"}).click();await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();
 await expect(page.getByRole("button",{name:/Tạo thiệp mới/})).toBeEnabled();await page.getByRole("button",{name:/Tạo thiệp mới/}).click();await expect(page.locator("[data-editor-ready=true]")).toBeVisible();
 await page.getByRole("link",{name:"Thiệp của tôi",exact:true}).click();await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();await page.getByRole("link",{name:"Chỉnh thiệp",exact:true}).first().click();await expect(page.locator("[data-editor-ready=true]")).toBeVisible();
 const url=page.url();await page.getByLabel("Chú rể",{exact:true}).fill("Tên Nháp Kiểm Thử");await expect(page.getByText("Chưa lưu",{exact:true})).toBeVisible();
 let prompts=0;const dismiss=async(dialog:import("@playwright/test").Dialog)=>{prompts++;await dialog.dismiss()};page.on("dialog",dismiss);
 await page.evaluate(()=>window.history.back());
 await expect.poll(()=>prompts,{timeout:5000}).toBe(1);
 await expect(page).toHaveURL(url);await expect(page.getByLabel("Chú rể",{exact:true})).toHaveValue("Tên Nháp Kiểm Thử");
 // Cancelling a direct link should not trigger a duplicate prompt.
 await page.getByRole("link",{name:"Thiệp của tôi",exact:true}).click();await expect.poll(()=>prompts).toBe(2);await expect(page).toHaveURL(url);
 // Saving clears the guard; the edited value is persisted and Back is now safe.
 await page.getByRole("button",{name:"Lưu bản nháp"}).click();await expect(page.getByRole("status").filter({hasText:"Đã lưu bản nháp"})).toBeVisible();
 await page.evaluate(()=>window.history.back());await expect(page.getByRole("heading",{name:"Thiệp của bạn"})).toBeVisible();await expect(page.getByRole("heading",{name:/Tên Nháp Kiểm Thử/})).toBeVisible();expect(prompts).toBe(2);page.off("dialog",dismiss);
});
