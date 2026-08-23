import io
P = '/home/yuchen_wang/.dsh/profiles/web/node_modules/dsh-client-ui-aqua/lib/client.js'
src = io.open(P, encoding='utf-8').read()
def rep(old, new, label):
    global src
    n = src.count(old)
    assert n == 1, f'{label}: expected 1 occurrence, got {n}'
    src = src.replace(old, new)
    print(f'OK  {label}')

# 1. zh locales
rep('\t\t\t"aqua.enable": "开启",\n\t\t\t"aqua.disable": "关闭",',
    '\t\t\t"aqua.enable": "开启",\n\t\t\t"aqua.disable": "关闭",\n\t\t\t"aqua.appearanceNav": "外观",\n\t\t\t"aqua.stateOn": "已开启",\n\t\t\t"aqua.stateOff": "已关闭",\n\t\t\t"aqua.disabledHint": "玻璃主题未启用，请在 通用设置 → 外观 中开启",',
    'zh locales')

# 2. en locales
rep('\t\t\t"aqua.enable": "On",\n\t\t\t"aqua.disable": "Off",',
    '\t\t\t"aqua.enable": "On",\n\t\t\t"aqua.disable": "Off",\n\t\t\t"aqua.appearanceNav": "Appearance",\n\t\t\t"aqua.stateOn": "On",\n\t\t\t"aqua.stateOff": "Off",\n\t\t\t"aqua.disabledHint": "The glass theme is disabled - enable it under General > Appearance",',
    'en locales')

# 3. GlassThemeCube component after AquaPluginCard region (before the css region)
cube = '''		//#region src/client/GlassThemeCube.tsx
		/**
		* Glass-theme cube registered into the General settings section
		* (`settings.general.item`): one cube next to the Appearance ones -
		* light, dark, system - toggling the whole glass theme. It keeps the
		* Appearance row's selector language (identical geometry and tokens)
		* so the two rows read as one surface.
		*/
		function GlassThemeCube(props) {
			const { t, setEnabled, useStore } = props;
			const enabled = useStore((s) => s.enabled);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					flexWrap: "wrap",
					gap: "8px",
					padding: "16px 0",
					borderBottom: "1px solid var(--dsw-alias-border-l2)"
				},
				children: (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-pressed": enabled,
					title: t("aqua.description"),
					onClick: () => {
						setEnabled(!enabled);
					},
					style: {
						boxSizing: "border-box",
						flex: "0 0 180px",
						display: "flex",
						flexDirection: "column",
						alignItems: "center",
						justifyContent: "center",
						gap: "4px",
						padding: "20px 32px",
						border: "1px solid var(--dsw-alias-border-l2)",
						borderRadius: "16px",
						background: enabled ? "var(--dsw-alias-bg-module-platform)" : "transparent",
						borderColor: enabled ? "var(--dsw-static-neutral-bluish-400)" : undefined,
						font: "inherit",
						fontSize: "14px",
						lineHeight: "22px",
						color: "var(--dsw-alias-label-primary)",
						cursor: "pointer"
					},
					children: [
						(0, react_jsx_runtime.jsx)("span", {
							children: t("aqua.title")
						}),
						(0, react_jsx_runtime.jsx)("span", {
							style: {
								fontSize: "12px",
								lineHeight: "18px",
								color: "var(--dsw-alias-label-secondary)"
							},
							children: enabled ? t("aqua.stateOn") : t("aqua.stateOff")
						})
					]
				})
			});
		}
		//#endregion
'''
old_tail = '\t\t//#endregion\n\t\t//#region \\0dsh-css'
idx = src.index(old_tail)
first = src[:idx+len('\t\t//#endregion\n')]
rest = src[idx+len('\t\t//#endregion\n'):]
assert rest.startswith('\t\t//#region \\0dsh-css'), 'css region anchor failed'
src = first + cube + '\t\t' + rest
print('OK  GlassThemeCube')

# 4. AquaAppearanceSection after AquaAppearanceRow region (before AquaControls region)
sec = '''		//#region src/client/AquaAppearanceSection.tsx
		/**
		* Dedicated Appearance page registered into the settings nav
		* (`settings.section`): the aqua row's controls rendered full-page.
		* The row renders nothing while the theme is off, so this page shows
		* a hint line instead of an empty column.
		*/
		function AquaAppearanceSection(props) {
			const { t, useStore } = props;
			const enabled = useStore((s) => s.enabled);
			if (!enabled) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				style: {
					color: "var(--dsw-alias-label-tertiary)",
					fontSize: "12px",
					lineHeight: "18px",
					margin: "8px 0"
				},
				children: t("aqua.disabledHint")
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AquaAppearanceRow, props);
		}
		//#endregion
'''
old_anchor = '\t\t//#endregion\n\t\t//#region src/client/AquaControls.tsx'
idx2 = src.index(old_anchor)
src = src[:idx2+len('\t\t//#endregion\n')] + sec + '\t\t' + src[idx2+len('\t\t//#endregion\n'):]
print('OK  AquaAppearanceSection')

# 5. apply: bind t after locale.register
rep('''		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "ui-aqua: settings dictionaries");''',
'''		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "ui-aqua: settings dictionaries");
			const t = ctx.locale.bind(NS);''',
    'apply t bind')

# 6. registrations swap
rep('''			ctx.slots.inject("settings.plugin.item", () => ctx.slots.register({
				name: "settings.plugin.item",
				key: "aqua",
				id: "aqua",
				order: 5,
				store: pluginStore,
				locale: NS,
				inject: pluginInjected
			}, AquaPluginCard));
			ctx.slots.inject("settings.general.item", () => ctx.slots.register({
				name: "settings.general.item",
				id: "aqua",
				order: 11,
				store: appearanceStore,
				locale: NS,
				inject: appearanceInjected
			}, AquaAppearanceRow));''',
'''			ctx.slots.inject("settings.general.item", () => ctx.slots.register({
				name: "settings.general.item",
				id: "aqua",
				order: 11,
				store: pluginStore,
				locale: NS,
				inject: pluginInjected
			}, GlassThemeCube));
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "appearance",
				order: 5,
				label: () => t("aqua.appearanceNav"),
				locale: NS,
				store: appearanceStore,
				inject: appearanceInjected
			}, AquaAppearanceSection));''',
    'registrations')

io.open(P, 'w', encoding='utf-8').write(src)
print('written', len(src))
