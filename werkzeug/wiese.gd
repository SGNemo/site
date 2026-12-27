extends SceneTree
## Fotografiert die leere Landschaft aus Brew Another Day in Farbe: ohne Anzeige, Figuren und Filmkorn. Ruft bilder.py auf.
var n := 0

func _initialize() -> void:
	change_scene_to_file("res://main.tscn")
	process_frame.connect(_bild)

func _leer(k: Node) -> void:
	for q in k.get_children():
		if q is Umgebung or q is Camera3D or q is Light3D or q is WorldEnvironment:
			continue
		if q is CanvasLayer or q is CanvasItem or q is VisualInstance3D:
			q.visible = false
		elif q is Node3D and q.find_children("*", "Umgebung", true, false).is_empty() and q.find_children("*", "Camera3D", true, false).is_empty():
			q.visible = false
		else:
			_leer(q)

func _bild() -> void:
	n += 1
	if n == 95: # Ab jetzt blendet das Spiel nichts mehr ein.
		current_scene.process_mode = Node.PROCESS_MODE_DISABLED
		_leer(current_scene)
		for u: Umgebung in current_scene.find_children("*", "Umgebung", true, false):
			u.vorn.visible_instance_count = 0
			u.wetter.visible_instance_count = 0
	if n == 100:
		await RenderingServer.frame_post_draw
		for a in OS.get_cmdline_user_args():
			if a.begins_with("ziel="):
				root.get_texture().get_image().save_png(a.trim_prefix("ziel="))
		quit()
